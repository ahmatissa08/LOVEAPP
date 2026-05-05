# 💕 LoveApp — App privée de couple

Application web full-stack en temps réel pour rester connecté à votre partenaire.

## Stack
- **Backend** : Node.js + Express + Socket.io + NeDB
- **Frontend** : React 18 + Vite + Tailwind CSS

## Features
- 🔐 Auth JWT (register/login)
- 💬 Chat temps réel (Socket.io WebSocket)
- 📍 Localisation GPS live (browser Geolocation API)
- 🖼 Galerie photos partagée (upload drag & drop)
- 🔔 Notifications push (browser Notification API)

---

## Installation & Lancement

### 1. Backend
```bash
cd backend
npm install
node server.js
# → Tourne sur http://localhost:3001
```

### 2. Frontend (autre terminal)
```bash
cd frontend
npm install
npm run dev
# → Tourne sur http://localhost:5173
```

---

## Utilisation

1. **Créer 2 comptes** — toi et ta meuf sur `http://localhost:5173`
   - Compte 1 : ton prénom + email + mot de passe
   - Compte 2 : son prénom + email + mot de passe (elle sur son appareil)

2. **Chat** — Messages temps réel instantanés avec indicateur de frappe

3. **Localisation** — Clique "Partager ma position" → le GPS se met à jour automatiquement toutes les 15 secondes. La carte s'affiche via OpenStreetMap.

4. **Photos** — Glisse-dépose ou clique pour uploader. Toutes les photos sont visibles par les deux.

5. **Notifications** — Accepter les notifications navigateur au premier lancement pour recevoir des alertes quand l'onglet est en arrière-plan.

---

## Variables d'environnement (backend/.env)
```
JWT_SECRET=change_this_secret
PORT=3001
CLIENT_URL=http://localhost:5173
```

## Déploiement (Railway)
1. Push sur GitHub
2. Créer 2 services Railway : `backend` et `frontend`
3. Frontend : ajouter `VITE_API_URL` pointant vers l'URL du backend
4. Modifier `vite.config.js` pour utiliser `process.env.VITE_API_URL` en prod

---

## Structure
```
loveapp/
├── backend/
│   ├── routes/
│   │   ├── auth.js         # Register, login, /me
│   │   ├── messages.js     # Historique messages
│   │   ├── photos.js       # Upload/delete photos
│   │   └── locations.js    # GPS positions
│   ├── middleware/
│   │   └── auth.js         # JWT middleware
│   ├── data/               # NeDB fichiers (auto-créé)
│   ├── uploads/            # Photos uploadées (auto-créé)
│   ├── db.js               # Couche base de données
│   └── server.js           # Express + Socket.io
└── frontend/
    └── src/
        ├── components/
        │   ├── Chat.jsx        # Chat temps réel
        │   ├── LocationMap.jsx # GPS + carte
        │   └── Gallery.jsx     # Galerie photos
        ├── pages/
        │   ├── AuthPage.jsx    # Login/Register
        │   └── AppPage.jsx     # Layout principal
        ├── context/
        │   └── AuthContext.jsx # Auth state
        ├── hooks/
        │   └── useNotifications.js
        └── lib/
            └── api.js          # Axios instance
```
