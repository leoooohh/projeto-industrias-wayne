const express = require("express");
const fs = require("fs");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = "batcaverna-super-secreta"; // 🔒 fixo, não muda entre execuções
const RESOURCE_FILE = "resources.json";

// =====================
// Middleware de autenticação
// =====================
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(403).json({ error: "Token ausente" });
    }

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            console.error("Erro ao validar token:", err.message);
            return res.status(403).json({ error: "Token expirado ou inválido" });
        }
        req.user = user;
        next();
    });
}

// =====================
// Rotas de login
// =====================
app.post("/api/login", (req, res) => {
    const { username, password } = req.body;

    // Usuários fixos só para teste
    const users = {
        batman: { password: "wayne123", role: "admin" },
        lucius: { password: "fox123", role: "manager" },
        alfred: { password: "pennyworth", role: "employee" }
    };

    const user = users[username];
    if (!user || user.password !== password) {
        return res.status(401).json({ error: "Usuário ou senha incorretos!" });
    }

    const token = jwt.sign({ username, role: user.role }, SECRET_KEY, { expiresIn: "1h" });
    res.json({ token });
});

// =====================
// Rotas de recursos
// =====================

// Listar recursos
app.get("/api/resources", authenticateToken, (req, res) => {
    fs.readFile(RESOURCE_FILE, "utf8", (err, data) => {
        if (err) {
            console.error("Erro ao ler resources.json:", err.message);
            return res.status(500).json({ error: "Erro ao ler recursos" });
        }
        const resources = JSON.parse(data || "[]");
        res.json(resources);
    });
});

// Adicionar recurso (apenas admin)
app.post("/api/resources", authenticateToken, (req, res) => {
    if (req.user.role !== "admin") {
        return res.status(401).json({ error: "Permissão negada: apenas administradores podem adicionar recursos" });
    }

    const { name, type } = req.body;
    if (!name || !type) {
        return res.status(400).json({ error: "Nome e tipo do recurso são obrigatórios" });
    }

    fs.readFile(RESOURCE_FILE, "utf8", (err, data) => {
        if (err) return res.status(500).json({ error: "Erro ao ler recursos" });

        const resources = JSON.parse(data || "[]");
        const newResource = { id: Date.now(), name, type };
        resources.push(newResource);

        fs.writeFile(RESOURCE_FILE, JSON.stringify(resources, null, 2), (err) => {
            if (err) return res.status(500).json({ error: "Erro ao salvar recurso" });
            res.json(newResource);
        });
    });
});

// Atualizar recurso
app.put("/api/resources/:id", authenticateToken, (req, res) => {
    if (req.user.role !== "admin") {
        return res.status(401).json({ error: "Permissão negada: apenas administradores podem atualizar recursos" });
    }

    const resourceId = parseInt(req.params.id);
    const { name, type } = req.body;

    fs.readFile(RESOURCE_FILE, "utf8", (err, data) => {
        if (err) return res.status(500).json({ error: "Erro ao ler recursos" });

        let resources = JSON.parse(data || "[]");
        const index = resources.findIndex(r => r.id === resourceId);
        if (index === -1) return res.status(404).json({ error: "Recurso não encontrado" });

        resources[index].name = name || resources[index].name;
        resources[index].type = type || resources[index].type;

        fs.writeFile(RESOURCE_FILE, JSON.stringify(resources, null, 2), (err) => {
            if (err) return res.status(500).json({ error: "Erro ao salvar recurso" });
            res.json(resources[index]);
        });
    });
});

// Remover recurso
app.delete("/api/resources/:id", authenticateToken, (req, res) => {
    if (req.user.role !== "admin") {
        return res.status(401).json({ error: "Permissão negada: apenas administradores podem remover recursos" });
    }

    const resourceId = parseInt(req.params.id);

    fs.readFile(RESOURCE_FILE, "utf8", (err, data) => {
        if (err) return res.status(500).json({ error: "Erro ao ler recursos" });

        let resources = JSON.parse(data || "[]");
        const newResources = resources.filter(r => r.id !== resourceId);

        if (resources.length === newResources.length) {
            return res.status(404).json({ error: "Recurso não encontrado" });
        }

        fs.writeFile(RESOURCE_FILE, JSON.stringify(newResources, null, 2), (err) => {
            if (err) return res.status(500).json({ error: "Erro ao salvar recurso" });
            res.json({ success: true });
        });
    });
});

// =====================
// Iniciar servidor
// =====================
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
