import { db } from './firebase-config.js';
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-firestore.js";

// Set Current Year in Footer
document.getElementById('currentYear').textContent = new Date().getFullYear();

// Header Scroll Effect
const header = document.querySelector('.header');
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// Mobile Menu Toggle
const mobileMenuBtn = document.querySelector('.mobile-menu');
const nav = document.querySelector('.nav');
const navLinks = document.querySelectorAll('.nav-list a');

mobileMenuBtn.addEventListener('click', () => {
    nav.classList.toggle('active');
    const icon = mobileMenuBtn.querySelector('i');
    if (nav.classList.contains('active')) {
        icon.classList.remove('fa-bars');
        icon.classList.add('fa-times');
    } else {
        icon.classList.remove('fa-times');
        icon.classList.add('fa-bars');
    }
});

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        nav.classList.remove('active');
        const icon = mobileMenuBtn.querySelector('i');
        icon.classList.remove('fa-times');
        icon.classList.add('fa-bars');
    });
});

// Scroll Reveal Animation
const revealElements = document.querySelectorAll('.reveal');

const revealCallback = (entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
        }
    });
};

const revealOptions = {
    threshold: 0.15,
    rootMargin: "0px 0px -50px 0px"
};

const revealObserver = new IntersectionObserver(revealCallback, revealOptions);

revealElements.forEach(el => revealObserver.observe(el));

// Select Service from Cards
window.selectService = function(serviceName) {
    const serviceSelect = document.getElementById('servico');
    if (serviceSelect) {
        serviceSelect.value = serviceName;
    }
};

// Telefone Mask
const phoneInput = document.getElementById('telefone');
if (phoneInput) {
    phoneInput.addEventListener('input', function (e) {
        let x = e.target.value.replace(/\D/g, '').match(/(\d{0,2})(\d{0,5})(\d{0,4})/);
        e.target.value = !x[2] ? x[1] : '(' + x[1] + ') ' + x[2] + (x[3] ? '-' + x[3] : '');
    });
}

// Form Handling
const bookingForm = document.getElementById('bookingForm');
const successMessage = document.getElementById('successMessage');
const btnNovoAgendamento = document.getElementById('btnNovoAgendamento');
const btnWhatsapp = document.getElementById('btnWhatsapp');

let bookingData = {};

bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Change button state to loading
    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    submitBtn.disabled = true;
    
    // Get form values
    bookingData = {
        nome: document.getElementById('nome').value.trim(),
        telefone: document.getElementById('telefone').value.trim(),
        servico: document.getElementById('servico').value,
        data: document.getElementById('data').value,
        horario: document.getElementById('horario').value,
        status: 'Pendente',
        criado_em: new Date().toISOString()
    };
    
    // Validação extra para garantir que dados vazios não sejam salvos
    if (!bookingData.nome || !bookingData.telefone || !bookingData.servico || !bookingData.data || !bookingData.horario) {
        alert("Por favor, preencha todos os campos obrigatórios.");
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
        return;
    }
    
    try {
        // Salvar no Firebase Firestore
        await addDoc(collection(db, "agendamentos"), bookingData);
        
        // Format Date (YYYY-MM-DD to DD/MM/YYYY)
        const dateParts = bookingData.data.split('-');
        const formattedDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
        
        // Populate success message
        document.getElementById('resNome').textContent = bookingData.nome;
        document.getElementById('resServico').textContent = bookingData.servico;
        document.getElementById('resData').textContent = formattedDate;
        document.getElementById('resHorario').textContent = bookingData.horario;
        
        // Toggle view
        bookingForm.classList.add('hidden');
        successMessage.classList.remove('hidden');
    } catch (error) {
        console.error("Erro ao salvar agendamento: ", error);
        alert("Ocorreu um erro de conexão ao tentar salvar seu agendamento. Por favor, tente novamente ou nos contate pelo WhatsApp.");
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
    }
});

// New Booking Button
btnNovoAgendamento.addEventListener('click', () => {
    bookingForm.reset();
    successMessage.classList.add('hidden');
    bookingForm.classList.remove('hidden');
});

// Send via WhatsApp Button
btnWhatsapp.addEventListener('click', () => {
    const phone = "5511999999999"; // Substitua pelo número de WhatsApp real
    
    // Format Date
    const dateParts = bookingData.data.split('-');
    const formattedDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
    
    const message = `Olá Rhayane! Gostaria de confirmar meu agendamento:%0A%0A*Nome:* ${bookingData.nome}%0A*Serviço:* ${bookingData.servico}%0A*Data:* ${formattedDate}%0A*Horário:* ${bookingData.horario}%0A%0AAguardo confirmação.`;
    
    const whatsappUrl = `https://wa.me/${phone}?text=${message}`;
    
    window.open(whatsappUrl, '_blank');
});

// --- ACESSO SECRETO AO ADMIN ---
// Clique 5 vezes rapidamente na logo do rodapé para abrir o painel
const secretBtn = document.getElementById('secret-admin-btn');
let clickCount = 0;
let clickTimer;

if (secretBtn) {
    secretBtn.addEventListener('click', () => {
        clickCount++;
        clearTimeout(clickTimer);
        
        if (clickCount >= 5) {
            window.open('admin.html', '_blank');
            clickCount = 0;
        } else {
            // Reseta a contagem após 2 segundos sem cliques
            clickTimer = setTimeout(() => {
                clickCount = 0;
            }, 2000);
        }
    });
}
