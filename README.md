# Ronald Wayne × Brand Deal System
## Deploy to Vercel (15 minutes)

---

### Step 1 — Create a free Vercel account
Go to https://vercel.com and sign up with GitHub or email.

---

### Step 2 — Get your Anthropic API key
1. Go to https://console.anthropic.com
2. Click "API Keys" in the left sidebar
3. Click "Create Key" and copy it somewhere safe

---

### Step 3 — Deploy the project
**Option A: Drag and drop (easiest)**
1. Go to https://vercel.com/new
2. Click "Browse" or drag the entire `brand-deal-system` folder onto the page
3. Vercel will detect it as a Next.js project automatically
4. Click "Deploy"

**Option B: GitHub**
1. Push this folder to a GitHub repo
2. Go to https://vercel.com/new
3. Import the repo
4. Click "Deploy"

---

### Step 4 — Add your API key
1. After deploying, go to your project dashboard on Vercel
2. Click "Settings" → "Environment Variables"
3. Add a new variable:
   - Name: `ANTHROPIC_API_KEY`
   - Value: (paste your API key from Step 2)
4. Click "Save"
5. Go to "Deployments" and click "Redeploy" on the latest deployment

---

### Step 5 — Add a custom domain (optional but recommended)
1. In your Vercel project, go to "Settings" → "Domains"
2. Add your domain, e.g. `brands.ronaldwayne.com`
3. Follow the DNS instructions Vercel provides
4. Your registrar (GoDaddy, Namecheap, etc.) is where you update DNS

---

### You're live.
Share the URL anywhere — Instagram bio, Stan page, email, stories.
No login required for users. Works on all devices including iPhone Safari.

---

### Costs
- Vercel hosting: **Free** (Hobby plan)
- Anthropic API: ~$0.01–0.03 per user session (web search enabled)
- Custom domain: whatever you already pay for it
