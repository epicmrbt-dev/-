import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
// @ts-ignore
import appIcon from './assets/images/app_icon_1782782170355.jpg';

// Dynamically generate a Web App Manifest at runtime with the compiled, hashed icon
const manifest = {
  name: "村人 VS 襲撃者 | Village Defense",
  short_name: "村人防衛戦",
  start_url: "/",
  display: "standalone",
  orientation: "portrait",
  background_color: "#020617",
  theme_color: "#020617",
  icons: [
    {
      src: appIcon,
      sizes: "192x192",
      type: "image/jpeg",
      purpose: "any"
    },
    {
      src: appIcon,
      sizes: "512x512",
      type: "image/jpeg",
      purpose: "any"
    },
    {
      src: appIcon,
      sizes: "192x192",
      type: "image/jpeg",
      purpose: "maskable"
    },
    {
      src: appIcon,
      sizes: "512x512",
      type: "image/jpeg",
      purpose: "maskable"
    }
  ]
};

const stringManifest = JSON.stringify(manifest);
const blob = new Blob([stringManifest], { type: 'application/manifest+json' });
const manifestURL = URL.createObjectURL(blob);
const link = document.createElement('link');
link.rel = 'manifest';
link.href = manifestURL;
document.head.appendChild(link);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
