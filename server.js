const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Pirlkam300',
    database: 'nutrici_db'
});

db.connect(err => {
    if (err) {
        console.error("❌ Erreur connexion MySQL :", err.message);
    } else {
        console.log("✅ Connecté à MySQL (nutrici_db) !");
    }
});

// --- CATALOGUE ---
app.get('/api/produits', (req, res) => {
    db.query('SELECT * FROM Produit', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// --- AUTHENTIFICATION ---
app.post('/api/login', (req, res) => {
    const { email, mot_de_passe } = req.body;
    db.query('SELECT id, nom, email, role FROM Utilisateur WHERE email = ? AND mot_de_passe = ?', [email, mot_de_passe], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length > 0) {
            res.json({ success: true, user: results[0] });
        } else {
            res.json({ success: false, message: "Identifiants incorrects." });
        }
    });
});

// --- GESTION DU PANIER (SPECIFIQUE A CHAQUE CLIENT) ---

// Obtenir le panier d'un client
app.get('/api/panier/:userId', (req, res) => {
    const query = `
        SELECT p.id as panier_id, pr.id as produit_id, pr.nom, pr.prixUnitaire, p.quantite
        FROM Panier p
        JOIN Produit pr ON p.produit_id = pr.id
        WHERE p.utilisateur_id = ?
    `;
    db.query(query, [req.params.userId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Ajouter au panier
app.post('/api/panier/ajouter', (req, res) => {
    const { utilisateur_id, produit_id } = req.body;

    // Vérifier si le produit est déjà dans le panier du client
    db.query('SELECT * FROM Panier WHERE utilisateur_id = ? AND produit_id = ?', [utilisateur_id, produit_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });

        if (results.length > 0) {
            // Incrémenter la quantité
            db.query('UPDATE Panier SET quantite = quantite + 1 WHERE id = ?', [results[0].id], (err2) => {
                if (err2) return res.status(500).json({ error: err2.message });
                res.json({ success: true, message: "Quantité mise à jour !" });
            });
        } else {
            // Insérer un nouvel élément
            db.query('INSERT INTO Panier (utilisateur_id, produit_id, quantite) VALUES (?, ?, 1)', [utilisateur_id, produit_id], (err2) => {
                if (err2) return res.status(500).json({ error: err2.message });
                res.json({ success: true, message: "Produit ajouté au panier !" });
            });
        }
    });
});

// Supprimer un élément du panier
app.delete('/api/panier/supprimer/:panierId', (req, res) => {
    db.query('DELETE FROM Panier WHERE id = ?', [req.params.panierId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, message: "Produit retiré du panier." });
    });
});

// --- ESPACE ADMIN ---

// Ajouter un produit
app.post('/api/admin/produits', (req, res) => {
    const { nom, prix, stock, description } = req.body;
    const reference = 'REF-' + Math.floor(1000 + Math.random() * 9000);

    const query = 'INSERT INTO Produit (reference, nom, prixUnitaire, qteStock, description) VALUES (?, ?, ?, ?, ?)';
    db.query(query, [reference, nom, prix, stock, description], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, message: "Produit ajouté au catalogue !" });
    });
});

// Supprimer un produit du catalogue (ADMIN)
app.delete('/api/admin/produits/:id', (req, res) => {
    db.query('DELETE FROM Produit WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, message: "Produit supprimé du catalogue." });
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Serveur NutriCI démarré : http://localhost:${PORT}`);
});