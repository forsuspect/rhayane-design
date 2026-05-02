import { auth, db } from './firebase-config.js';
import { signInWithEmailAndPassword, signOut, updateProfile, setPersistence, browserLocalPersistence, browserSessionPersistence } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-firestore.js";

// --- VARIÁVEIS GLOBAIS ---
let agendamentos = [];
let itemToDeleteId = null;

// --- ELEMENTOS DA UI ---
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('admin-dashboard');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const btnLogout = document.getElementById('btn-logout');

const tableBody = document.getElementById('table-body');
const noDataMsg = document.getElementById('no-data-msg');

const statTotal = document.getElementById('stat-total');
const statPending = document.getElementById('stat-pending');
const statConfirmed = document.getElementById('stat-confirmed');
const statCanceled = document.getElementById('stat-canceled');
const statToday = document.getElementById('stat-today');
const statClients = document.getElementById('stat-clients');

const searchName = document.getElementById('search-name');
const filterService = document.getElementById('filter-service');
const filterDate = document.getElementById('filter-date');
const filterStatus = document.getElementById('filter-status');
const btnClearFilters = document.getElementById('btn-clear-filters');

const modal = document.getElementById('confirm-modal');
const btnConfirmDelete = document.getElementById('btn-confirm-delete');
const btnCancelDelete = document.getElementById('btn-cancel-delete');
const closeBtns = document.querySelectorAll('.close-modal');

const mobileToggle = document.getElementById('mobile-toggle');
const sidebar = document.querySelector('.sidebar');

// --- SISTEMA DE ABAS (VIEWS) ---
const sidebarLinks = document.querySelectorAll('.sidebar-menu li');
const viewSections = document.querySelectorAll('.view-section');

sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Remove active class from all links
        sidebarLinks.forEach(l => l.classList.remove('active'));
        // Add active class to clicked
        link.classList.add('active');
        
        // Hide all sections
        viewSections.forEach(sec => sec.classList.add('hidden'));
        
        // Show target section
        const targetId = link.getAttribute('data-target');
        if (targetId) {
            document.getElementById(targetId).classList.remove('hidden');
            
            // Render specific tables if needed
            if (targetId === 'view-clientes') {
                renderClientsTable();
            }
        }
        
        // Mobile sidebar auto-close
        if (window.innerWidth <= 992) {
            sidebar.classList.remove('active');
        }
    });
});

// --- SISTEMA DE LOGIN (Firebase Auth) ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    let email = document.getElementById('username').value.trim(); 
    // Truque: Firebase exige formato de email. Se o admin digitar só o nome de usuário, adicionamos o domínio fantasma
    if (!email.includes('@')) {
        email = email + '@rhayanesantos.com.br';
    }
    const pass = document.getElementById('password').value;
    const rememberMe = document.getElementById('remember-me')?.checked;
    
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = "Autenticando...";
    submitBtn.disabled = true;
    
    try {
        // Configura se o Firebase deve manter o usuário logado ao fechar o navegador
        if (rememberMe) {
            await setPersistence(auth, browserLocalPersistence);
        } else {
            await setPersistence(auth, browserSessionPersistence);
        }
        
        await signInWithEmailAndPassword(auth, email, pass);
        loginScreen.classList.add('hidden');
        dashboardScreen.classList.remove('hidden');
        updateUserDisplay();
        await loadDataFromFirebase();
    } catch (error) {
        console.error("Erro no login:", error);
        loginError.textContent = "Usuário ou senha incorretos!";
        loginError.classList.remove('hidden');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

async function performLogout() {
    try {
        await signOut(auth);
        dashboardScreen.classList.add('hidden');
        loginScreen.classList.remove('hidden');
        loginForm.reset();
        loginError.classList.add('hidden');
        agendamentos = [];
        tableBody.innerHTML = '';
        
        // Reset to dashboard view
        sidebarLinks.forEach(l => l.classList.remove('active'));
        sidebarLinks[0].classList.add('active');
        viewSections.forEach(sec => sec.classList.add('hidden'));
        document.getElementById('view-dashboard').classList.remove('hidden');
        
    } catch(error) {
        console.error("Erro ao fazer logout", error);
    }
}

btnLogout.addEventListener('click', performLogout);

const btnLogoutSettings = document.getElementById('btn-logout-settings');
if (btnLogoutSettings) {
    btnLogoutSettings.addEventListener('click', performLogout);
}

// --- SISTEMA DE PERFIL E CONFIGURAÇÕES ---
function updateUserDisplay() {
    const user = auth.currentUser;
    if (user) {
        const topbarName = document.getElementById('topbar-user-name');
        const configEmail = document.getElementById('config-email');
        const configName = document.getElementById('config-display-name');
        
        let displayUsername = user.email;
        if (displayUsername.endsWith('@rhayanesantos.com.br')) {
            displayUsername = displayUsername.replace('@rhayanesantos.com.br', '');
        }
        
        const displayName = user.displayName || displayUsername;
        
        if (topbarName) topbarName.textContent = displayName;
        if (configEmail) configEmail.value = displayUsername;
        if (configName) configName.value = user.displayName || '';
    }
}

const settingsForm = document.getElementById('settings-form');
if (settingsForm) {
    settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newName = document.getElementById('config-display-name').value.trim();
        const btnSave = document.getElementById('btn-save-settings');
        
        if (auth.currentUser) {
            const oldText = btnSave.textContent;
            btnSave.textContent = "Salvando...";
            btnSave.disabled = true;
            
            try {
                await updateProfile(auth.currentUser, { displayName: newName });
                updateUserDisplay();
                alert("Nome atualizado com sucesso!");
            } catch (error) {
                console.error("Erro ao atualizar perfil", error);
                alert("Erro ao atualizar o nome.");
            } finally {
                btnSave.textContent = oldText;
                btnSave.disabled = false;
            }
        }
    });
}

// --- TOGGLE MOBILE SIDEBAR ---
mobileToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

// --- FIREBASE DATA FETCHING ---
async function loadDataFromFirebase() {
    try {
        const querySnapshot = await getDocs(collection(db, "agendamentos"));
        agendamentos = [];
        querySnapshot.forEach((docSnap) => {
            agendamentos.push({
                id: docSnap.id,
                ...docSnap.data()
            });
        });
        
        // Sort by created_at descending
        agendamentos.sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em));
        
        updateDashboard();
        renderTable();
        renderClientsTable(); // Precálcula clientes
    } catch(error) {
        console.error("Erro ao buscar dados do Firebase: ", error);
        alert("Erro ao buscar agendamentos do banco de dados.");
    }
}

// --- FUNÇÕES DE RENDERIZAÇÃO ---
function getFilteredData() {
    return agendamentos.filter(item => {
        const matchName = item.nome.toLowerCase().includes(searchName.value.toLowerCase());
        const matchService = filterService.value === "" || item.servico === filterService.value;
        const matchDate = filterDate.value === "" || item.data === filterDate.value;
        const matchStatus = filterStatus.value === "" || item.status === filterStatus.value;
        
        return matchName && matchService && matchDate && matchStatus;
    });
}

function formatDateBR(dateString) {
    if (!dateString) return "";
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
}

function renderTable() {
    const data = getFilteredData();
    tableBody.innerHTML = '';
    
    if (data.length === 0) {
        noDataMsg.classList.remove('hidden');
        document.querySelector('.data-table').classList.add('hidden');
    } else {
        noDataMsg.classList.add('hidden');
        document.querySelector('.data-table').classList.remove('hidden');
        
        data.forEach(agendamento => {
            const tr = document.createElement('tr');
            
            // Format status badge class
            const statusClass = `status-${agendamento.status.toLowerCase()}`;
            
            tr.innerHTML = `
                <td><strong>${agendamento.nome}</strong></td>
                <td>${agendamento.telefone}</td>
                <td>${agendamento.servico}</td>
                <td>${formatDateBR(agendamento.data)}</td>
                <td>${agendamento.horario}</td>
                <td><span class="status-badge ${statusClass}">${agendamento.status}</span></td>
                <td>
                    <div class="actions">
                        <button class="btn-icon btn-whatsapp-sm" title="Chamar no WhatsApp" onclick="window.openWhatsApp('${agendamento.telefone}', '${agendamento.nome}', '${agendamento.data}', '${agendamento.horario}')"><i class="fab fa-whatsapp"></i></button>
                        ${agendamento.status !== 'Confirmado' ? `<button class="btn-icon btn-confirm-sm" title="Confirmar" onclick="window.changeStatus('${agendamento.id}', 'Confirmado')"><i class="fas fa-check"></i></button>` : ''}
                        ${agendamento.status !== 'Cancelado' ? `<button class="btn-icon btn-cancel-sm" title="Cancelar" onclick="window.changeStatus('${agendamento.id}', 'Cancelado')"><i class="fas fa-ban"></i></button>` : ''}
                        <button class="btn-icon btn-delete-sm" title="Excluir" onclick="window.promptDelete('${agendamento.id}')"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

function renderClientsTable() {
    const clientsMap = {};
    agendamentos.forEach(a => {
        // Usa o telefone como identificador único
        const key = a.telefone; 
        if (!clientsMap[key]) {
            clientsMap[key] = { nome: a.nome, telefone: a.telefone, count: 0 };
        }
        clientsMap[key].count++;
    });
    
    // Ordena do cliente que mais agendou para o que menos agendou
    const clientsList = Object.values(clientsMap).sort((a, b) => b.count - a.count);
    
    const clientsTbody = document.getElementById('clients-table-body');
    if (clientsTbody) {
        clientsTbody.innerHTML = '';
        clientsList.forEach(client => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${client.nome}</strong></td>
                <td>${client.telefone}</td>
                <td><span class="status-badge status-confirmado" style="background-color: var(--color-primary); color: white;">${client.count} serviço(s)</span></td>
            `;
            clientsTbody.appendChild(tr);
        });
    }
}

function updateDashboard() {
    statTotal.textContent = agendamentos.length;
    
    const pendentes = agendamentos.filter(a => a.status === 'Pendente').length;
    const confirmados = agendamentos.filter(a => a.status === 'Confirmado').length;
    const cancelados = agendamentos.filter(a => a.status === 'Cancelado').length;
    
    statPending.textContent = pendentes;
    statConfirmed.textContent = confirmados;
    statCanceled.textContent = cancelados;
    
    // Hoje
    const today = new Date().toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" }).split(' ')[0];
    const todayCount = agendamentos.filter(a => a.data === today).length;
    statToday.textContent = todayCount;
    
    // Clientes Únicos
    const uniqueClients = new Set(agendamentos.map(a => a.nome.toLowerCase().trim())).size;
    statClients.textContent = uniqueClients;
}

// --- AÇÕES DA TABELA (FIREBASE) ---
window.changeStatus = async function(id, newStatus) {
    try {
        const agendamentoRef = doc(db, "agendamentos", id);
        await updateDoc(agendamentoRef, {
            status: newStatus
        });
        
        // Atualiza localmente
        const index = agendamentos.findIndex(a => a.id === id);
        if (index !== -1) {
            agendamentos[index].status = newStatus;
        }
        
        updateDashboard();
        renderTable();
    } catch(error) {
        console.error("Erro ao atualizar status: ", error);
        alert("Erro ao atualizar status.");
    }
}

window.openWhatsApp = function(telefone, nome, data, horario) {
    // Remove não numéricos do telefone
    let num = telefone.replace(/\D/g, '');
    if (!num.startsWith('55')) num = '55' + num;
    
    const msg = `Olá ${nome}, tudo bem? Aqui é da central de Rhayane Santos Design de Sobrancelhas. Gostaria de falar sobre o seu agendamento para o dia ${formatDateBR(data)} às ${horario}.`;
    const url = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
}

window.promptDelete = function(id) {
    itemToDeleteId = id;
    modal.classList.remove('hidden');
}

// --- MODAL EXCLUIR ---
btnConfirmDelete.addEventListener('click', async () => {
    if (itemToDeleteId) {
        const oldBtnText = btnConfirmDelete.textContent;
        btnConfirmDelete.textContent = "Excluindo...";
        btnConfirmDelete.disabled = true;
        
        try {
            await deleteDoc(doc(db, "agendamentos", itemToDeleteId));
            
            // Atualiza localmente
            agendamentos = agendamentos.filter(a => a.id !== itemToDeleteId);
            updateDashboard();
            renderTable();
            renderClientsTable();
            modal.classList.add('hidden');
        } catch(error) {
            console.error("Erro ao deletar: ", error);
            alert("Erro ao tentar deletar o agendamento.");
        } finally {
            btnConfirmDelete.textContent = oldBtnText;
            btnConfirmDelete.disabled = false;
            itemToDeleteId = null;
        }
    }
});

const closeModal = () => {
    modal.classList.add('hidden');
    itemToDeleteId = null;
}

btnCancelDelete.addEventListener('click', closeModal);
closeBtns.forEach(btn => btn.addEventListener('click', closeModal));

// --- FILTROS ---
[searchName, filterService, filterDate, filterStatus].forEach(el => {
    el.addEventListener('input', renderTable);
});

btnClearFilters.addEventListener('click', () => {
    searchName.value = '';
    filterService.value = '';
    filterDate.value = '';
    filterStatus.value = '';
    renderTable();
});
