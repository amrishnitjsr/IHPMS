# IHPMS Frontend - Vercel Deployment Guide

## Prerequisites
- GitHub account
- Vercel account (sign up at https://vercel.com)
- Backend deployed at: https://ihpms-hospital-management-system.onrender.com

## Step 1: Update Backend CORS Configuration

First, update your backend to allow requests from Vercel domain.

In `server.js` or wherever CORS is configured, update:

```javascript
const corsOptions = {
  origin: [
    'http://localhost:3000',
    'https://your-app-name.vercel.app',  // Add this after deployment
    'https://*.vercel.app'  // Allow all Vercel preview deployments
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
```

## Step 2: Push Code to GitHub

1. Create a new repository on GitHub
2. Push your frontend code:

```bash
cd d:\projects\IHPMS\frontend
git init
git add .
git commit -m "Initial commit - Frontend ready for deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ihpms-frontend.git
git push -u origin main
```

## Step 3: Deploy on Vercel

### Option A: Deploy via Vercel Dashboard (Recommended)

1. Go to https://vercel.com/dashboard
2. Click "Add New..." → "Project"
3. Import your GitHub repository (authorize GitHub access if needed)
4. Configure project:
   - **Framework Preset**: Create React App
   - **Root Directory**: `./` (or leave default)
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`
   - **Install Command**: `npm install`

5. Add Environment Variables:
   - Click "Environment Variables"
   - Add: `REACT_APP_API_URL` = `https://ihpms-hospital-management-system.onrender.com/api`

6. Click "Deploy"

### Option B: Deploy via Vercel CLI

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Login to Vercel:
```bash
vercel login
```

3. Deploy from frontend directory:
```bash
cd d:\projects\IHPMS\frontend
vercel
```

4. Follow prompts:
   - Set up and deploy? `Y`
   - Which scope? (Select your account)
   - Link to existing project? `N`
   - What's your project's name? `ihpms-frontend`
   - In which directory is your code located? `./`
   - Want to override settings? `Y`
   - Build Command: `npm run build`
   - Output Directory: `build`
   - Development Command: `npm start`

5. Set environment variable:
```bash
vercel env add REACT_APP_API_URL production
```
Then enter: `https://ihpms-hospital-management-system.onrender.com/api`

6. Deploy to production:
```bash
vercel --prod
```

## Step 4: Update Backend CORS with Your Vercel URL

After deployment, Vercel will give you a URL like: `https://ihpms-frontend.vercel.app`

Update your backend `server.js`:

```javascript
const corsOptions = {
  origin: [
    'http://localhost:3000',
    'https://ihpms-frontend.vercel.app',  // Your actual Vercel URL
    'https://*.vercel.app'
  ],
  credentials: true
};
```

Redeploy your backend on Render after this change.

## Step 5: Test Your Deployment

1. Visit your Vercel URL: `https://ihpms-frontend.vercel.app`
2. Try to login
3. Check browser console for any CORS errors
4. Test all features:
   - Login/Logout
   - Patient search
   - Medicine issuing
   - Records viewing
   - Walk-in patients

## Troubleshooting

### CORS Errors
- Make sure backend CORS includes your Vercel domain
- Check if API URL in frontend is correct
- Redeploy backend after CORS changes

### API Connection Failed
- Verify `REACT_APP_API_URL` environment variable in Vercel
- Make sure backend is running on Render
- Check if backend URL is accessible (visit it in browser)

### Build Errors
- Check build logs in Vercel dashboard
- Make sure all dependencies are in `package.json`
- Try building locally first: `npm run build`

### Environment Variables Not Working
- Environment variables must start with `REACT_APP_`
- Redeploy after adding environment variables
- Check if variables are set in Vercel dashboard

## Continuous Deployment

Vercel automatically redeploys when you push to GitHub:

1. Make changes to your code
2. Commit and push:
```bash
git add .
git commit -m "Update feature"
git push
```
3. Vercel automatically builds and deploys

## Custom Domain (Optional)

1. In Vercel Dashboard → Project Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed by Vercel
4. Update backend CORS to include your custom domain

## Production Checklist

✅ Backend CORS configured with Vercel domain
✅ Environment variables set in Vercel
✅ Build succeeds without errors
✅ Login functionality works
✅ API calls successful
✅ All features tested
✅ No console errors
✅ Mobile responsive
✅ HTTPS enabled (automatic on Vercel)

## Vercel Commands Reference

```bash
vercel                    # Deploy to preview
vercel --prod            # Deploy to production
vercel env ls            # List environment variables
vercel logs              # View deployment logs
vercel domains           # Manage domains
vercel alias             # Manage domain aliases
```

## Your Deployment URLs

- **Backend**: https://ihpms-hospital-management-system.onrender.com
- **Frontend**: https://[your-app-name].vercel.app (after deployment)
- **API Endpoint**: https://ihpms-hospital-management-system.onrender.com/api

## Support

- Vercel Docs: https://vercel.com/docs
- Render Docs: https://render.com/docs
- React Docs: https://reactjs.org/docs

---

**Note**: First deployment takes 2-3 minutes. Subsequent deployments are faster (30-60 seconds).
