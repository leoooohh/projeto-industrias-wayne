let token = '';

// =========================
// Funções auxiliares
// =========================
async function debugFetch(url, options = {}, action = "requisição") {
    console.log(`📤 [DEBUG] Enviando ${action}:`, {
        url,
        method: options.method || "GET",
        headers: options.headers,
        body: options.body ? JSON.parse(options.body) : null
    });

    const res = await fetch(url, options);

    console.log(`📥 [DEBUG] Resposta de ${action}:`, {
        status: res.status,
        statusText: res.statusText
    });

    return res;
}

// =========================
// Login
// =========================
async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const res = await debugFetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    }, "login");

    if (res.ok) {
        const data = await res.json();
        token = data.token;

        // ✅ Salvar token no localStorage
        localStorage.setItem("token", token);
        localStorage.setItem("username", username);

        document.getElementById('login-container').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        document.getElementById('user-info').textContent = `Usuário logado: ${username}`;

        if (username === "batman") {
            document.getElementById('admin-panel').style.display = 'block';
        }

        loadDashboard();
        loadResources();
    } else {
        alert('Usuário ou senha incorretos!');
    }
}

// =========================
// Logout
// =========================
function logout() {
    token = '';
    localStorage.removeItem("token");
    localStorage.removeItem("username");

    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('login-container').style.display = 'block';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('admin-panel').style.display = 'none';
}

// =========================
// Restaurar sessão ao carregar a página
// =========================
window.onload = () => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("username");

    if (savedToken) {
        token = savedToken;
        document.getElementById('login-container').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        document.getElementById('user-info').textContent = `Usuário logado: ${savedUser}`;

        if (savedUser === "batman") {
            document.getElementById('admin-panel').style.display = 'block';
        }

        loadDashboard();
        loadResources();
    }
};

// =========================
// Recursos
// =========================
async function loadResources() {
    const res = await debugFetch('http://localhost:3000/api/resources', {
        headers: { Authorization: `Bearer ${token}` }
    }, "carregar recursos");

    if (res.ok) {
        const resources = await res.json();
        const list = document.getElementById('resource-list');
        list.innerHTML = '';
        resources.forEach(r => {
            const li = document.createElement('li');
            li.innerHTML = `
                ${r.name} (${r.type})
                <button type="button" onclick="updateResource(${r.id})">Editar</button>
                <button type="button" onclick="deleteResource(${r.id})">Remover</button>
            `;
            list.appendChild(li);
        });
    } else {
        console.warn("Erro ao carregar recursos:", res.status);
    }
}

async function addResource() {
    const name = document.getElementById('resource-name').value;
    const type = document.getElementById('resource-type').value;

    const res = await debugFetch('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, type })
    }, "adicionar recurso");

    if (res.ok) {
        alert('Recurso adicionado!');
        loadResources();
        loadDashboard();
    } else {
        alert('Erro ao adicionar recurso.');
    }
}

async function deleteResource(id) {
    const res = await debugFetch(`http://localhost:3000/api/resources/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
    }, "remover recurso");

    if (res.ok) {
        alert('Recurso removido!');
        loadResources();
        loadDashboard();
    } else {
        alert('Erro ao remover recurso.');
    }
}

async function updateResource(id) {
    const name = prompt("Novo nome:");
    const type = prompt("Novo tipo:");

    const res = await debugFetch(`http://localhost:3000/api/resources/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, type })
    }, "atualizar recurso");

    if (res.ok) {
        alert('Recurso atualizado!');
        loadResources();
        loadDashboard();
    } else {
        alert('Erro ao atualizar recurso.');
    }
}

// =========================
// Dashboard
// =========================
let resourceChart;

async function loadDashboard() {
    const res = await debugFetch('http://localhost:3000/api/resources', {
        headers: { Authorization: `Bearer ${token}` }
    }, "carregar dashboard");

    if (res.ok) {
        const resources = await res.json();

        document.getElementById('total-resources').textContent = resources.length;
        document.getElementById('active-users').textContent = 3;
        document.getElementById('security-alerts').textContent = Math.floor(Math.random() * 5);

        const types = {};
        resources.forEach(r => {
            types[r.type] = (types[r.type] || 0) + 1;
        });

        const ctx = document.getElementById('resourceChart').getContext('2d');
        if (resourceChart) resourceChart.destroy();

        resourceChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: Object.keys(types),
                datasets: [{
                    data: Object.values(types),
                    backgroundColor: ['#f2aa4c', '#5bc0de', '#d9534f', '#5cb85c']
                }]
            }
        });

        const activityLog = document.getElementById('activity-log');
        activityLog.innerHTML = '';
        const mockActivities = [
            "Batman acessou o Batmóvel",
            "Lucius adicionou novo dispositivo",
            "Alfred fez manutenção no Batsinal"
        ];
        mockActivities.forEach(act => {
            const li = document.createElement('li');
            li.textContent = act;
            activityLog.appendChild(li);
        });
    } else {
        console.warn("Erro ao carregar dashboard:", res.status);
    }
}
