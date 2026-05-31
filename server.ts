import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getValidEnv(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase().includes("your_") || trimmed.toLowerCase().includes("placeholder") || trimmed === "test" || trimmed.length < 20) {
    return null;
  }
  return trimmed;
}

let cachedAuth: { token: string; baseUrl: string; clientId: string; expiry: number } | null = null;

async function getPayPalAccessToken() {
  // Check cached auth
  if (cachedAuth && Date.now() < cachedAuth.expiry) {
    return cachedAuth;
  }

  const envClientId = process.env.VITE_PAYPAL_CLIENT_ID;
  const envSecret = process.env.PAYPAL_CLIENT_SECRET;
  
  const clientIdsToTry: string[] = [];
  const clientSecretsToTry: string[] = [];
  
  const validEnvId = getValidEnv(envClientId);
  const validEnvSecret = getValidEnv(envSecret);
  
  if (validEnvId && validEnvSecret) {
    clientIdsToTry.push(validEnvId);
    clientSecretsToTry.push(validEnvSecret);
  }
  
  const defaultClientId = "AURei1APJ-AJPboYkrH39y41geW3-03aGRNmzQ67txROcqx035ErcLGUKXLFRoHZZrRV6m0YxFB6z4Uy";
  const defaultClientSecret = "EMvcejl8edYttmXbaK6pExnVBkWePFlaMdIEh7zJ71ksJ5a2AGmgbQ0OPRVKGl1Z7eXa-Xx2BJ9RNniP";
  
  if (validEnvId !== defaultClientId) {
    clientIdsToTry.push(defaultClientId);
    clientSecretsToTry.push(defaultClientSecret);
  }
  
  let lastError: any = null;
  const errStrings: string[] = [];
  
  for (let i = 0; i < clientIdsToTry.length; i++) {
    const clientId = clientIdsToTry[i];
    const clientSecret = clientSecretsToTry[i];
    const isFallback = clientId === defaultClientId;
    
    const auth = Buffer.from(`${clientId.trim()}:${clientSecret.trim()}`).toString("base64");
    
    const environments = [
      { name: "Live", url: "https://api-m.paypal.com" },
      { name: "Sandbox", url: "https://api-m.sandbox.paypal.com" }
    ];
    
    for (const env of environments) {
      try {
        const response = await fetch(`${env.url}/v1/oauth2/token`, {
          method: "POST",
          headers: {
            "Authorization": `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: "grant_type=client_credentials"
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log(`[PayPal] Successfully authenticated on ${env.name} using ClientID: ${clientId.substring(0, 10)}...`);
          
          const expiresInMs = (data.expires_in || 32400) * 1000;
          cachedAuth = {
            token: data.access_token,
            baseUrl: env.url,
            clientId: clientId,
            expiry: Date.now() + expiresInMs - 60000 // 1 min buffer
          };
          return cachedAuth;
        } else {
          const errText = await response.text();
          errStrings.push(`ID ${clientId.substring(0, 10)}... on ${env.name} Auth failed (Status: ${response.status}): ${errText}`);
          lastError = new Error(errText);
        }
      } catch (err: any) {
        errStrings.push(`ID ${clientId.substring(0, 10)}... on ${env.name} Fetch exception: ${err.message}`);
        lastError = err;
      }
    }
  }
  
  // Non-intrusive error summaries when everything completely fails
  console.warn(`[PayPal] All credentials authentication attempts failed:\n${errStrings.join("\n")}`);
  throw new Error(`PayPal Auth Error: ${lastError ? lastError.message : 'All auth attempts failed'}`);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // In-memory traffic analytics store
  const analyticsData = {
    pageViews: 0,
    clicksPlayNow: 0,
    gameStartsSolo: 0,
    gameStartsDuel: 0,
    shares: 0,
  };

  // POST endpoint to register traffic/activity events
  app.post("/api/analytics/track", (req, res) => {
    const { event } = req.body;
    if (event && event in analyticsData) {
      analyticsData[event as keyof typeof analyticsData]++;
      res.json({ success: true, count: analyticsData[event as keyof typeof analyticsData] });
    } else {
      res.status(400).json({ error: "Invalid event type" });
    }
  });

  // GET endpoint to fetch traffic analytics summary
  app.get("/api/analytics/stats", (req, res) => {
    res.json(analyticsData);
  });

  // API Route to fetch active PayPal Client ID Config
  app.get("/api/paypal/config", async (req, res) => {
    try {
      const { clientId } = await getPayPalAccessToken();
      res.json({ clientId });
    } catch (error: any) {
      res.json({ clientId: "AURei1APJ-AJPboYkrH39y41geW3-03aGRNmzQ67txROcqx035ErcLGUKXLFRoHZZrRV6m0YxFB6z4Uy" });
    }
  });

  // API Route for creating an order
  app.post("/api/paypal/create-order", async (req, res) => {
    try {
      const { token, baseUrl, clientId } = await getPayPalAccessToken();
      
      const purchaseUnit: any = {
        amount: {
          currency_code: "USD",
          value: "5.00"
        },
        payee: {
          merchant_id: "EBCFDRSQ5R884"
        },
        description: "Math Tug-of-War: Full Version"
      };

      console.log(`[PayPal] Requesting checkout order draft with explicit payee: EBCFDRSQ5R884`);

      const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [purchaseUnit]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.warn(`[PayPal] Order creation failed with status ${response.status}: ${errorText}`);
        throw new Error(`PayPal Create Order Error: ${errorText}`);
      }

      const order = await response.json();
      res.json(order);
    } catch (error: any) {
      console.error("PayPal Order Creation Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API Route for capturing an order
  app.post("/api/paypal/capture-order", async (req, res) => {
    try {
      const { orderID } = req.body;
      if (!orderID) {
        return res.status(400).json({ error: "Missing orderID" });
      }

      const { token, baseUrl } = await getPayPalAccessToken();
      const response = await fetch(`${baseUrl}/v2/checkout/orders/${orderID}/capture`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`PayPal Capture Order Error: ${await response.text()}`);
      }

      const capture = await response.json();
      res.json(capture);
    } catch (error: any) {
      console.error("PayPal Order Capture Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
