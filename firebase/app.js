import { db } from "./firebaseConfig.js";
import {
  loginUser,
  logoutUser,
  onAuthStateChange,
  saveUserExtraInfo,
  userExtraInfo,
  userRole,
} from "./auth.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  getDoc,
  Timestamp,
  where,
  limit,
} from "firebase/firestore";
import { renderMateriaisTab } from "./materiais.js";
import { renderMovimentacoes } from "./movimentacoes.js";
import { loadDashboard } from "./dashboard.js";
import { renderFerramentas } from "./ferramentas.js";
import { renderPerfil } from "./perfil.js";
import { renderMoinho } from "./moinho.js";
import { renderHistorico } from "./historico.js";

let currentUser = null;
let currentUserRole = null;

const loginContainer = document.getElementById("loginContainer");
const appContainer = document.getElementById("appContainer");
const loginBtn = document.getElementById("doLoginBtn");
const logoutBtn = document.getElementById("logoutBtnGlobal");
const userNameSpan = document.getElementById("userNameDisplay");
const userRoleBadge = document.getElementById("userRoleBadge");
const userTurnoDisplay = document.getElementById("userTurnoDisplay");

// Modal
const modal = document.getElementById("editModal");
let currentEditItem = null;
let currentEditType = null;

// ========== SEED INICIAL ==========
async function seedInitialData() {
  try {
    const materiaisRef = collection(db, "materiais");
    const snapshot = await getDocs(materiaisRef);

    if (snapshot.empty) {
      const materiaisDemo = [
        {
          codigo: "PL001",
          nome: "Resina ABS",
          marca: "Braskem",
          quantidade: 45,
          unidade: "kg",
          categoria: "Termoplástico",
          estoqueMinimo: 10,
          observacoes: "",
        },
        {
          codigo: "PL002",
          nome: "Corante Azul",
          marca: "Clariant",
          quantidade: 2.5,
          unidade: "kg",
          categoria: "Aditivo",
          estoqueMinimo: 0.5,
          observacoes: "",
        },
        {
          codigo: "PL003",
          nome: "Mold Release",
          marca: "3M",
          quantidade: 800,
          unidade: "g",
          categoria: "Desmoldante",
          estoqueMinimo: 200,
          observacoes: "",
        },
        {
          codigo: "PL004",
          nome: "Policarbonato",
          marca: "SABIC",
          quantidade: 30,
          unidade: "kg",
          categoria: "Termoplástico",
          estoqueMinimo: 5,
          observacoes: "",
        },
      ];
      for (let m of materiaisDemo) {
        await addDoc(materiaisRef, { ...m, createdAt: Timestamp.now() });
      }
    }

    const ferramentasRef = collection(db, "ferramentas");
    const fSnapshot = await getDocs(ferramentasRef);

    if (fSnapshot.empty) {
      const ferramentasDemo = [
        {
          codigo: "F001",
          nome: "Moinho de Rotor",
          quantidade: 1,
          estado: "Bom",
          emUso: false,
          utilizadoPor: null,
          dataRetirada: null,
        },
        {
          codigo: "F002",
          nome: "Prensa Hidráulica",
          quantidade: 1,
          estado: "Regular",
          emUso: false,
          utilizadoPor: null,
          dataRetirada: null,
        },
        {
          codigo: "F003",
          nome: "Estufa de Secagem",
          quantidade: 1,
          estado: "Ótimo",
          emUso: false,
          utilizadoPor: null,
          dataRetirada: null,
        },
      ];
      for (let f of ferramentasDemo) {
        await addDoc(ferramentasRef, f);
      }
    }

    const moinhoRef = doc(db, "moinho", "estoque");
    const moinhoDoc = await getDoc(moinhoRef);
    if (!moinhoDoc.exists()) {
      await setDoc(moinhoRef, {
        materiaisReciclaveis: 0,
        capacidadeMax: 100,
        historico: [],
      });
    }
  } catch (error) {
    console.error("Erro ao seedar dados:", error);
  }
}

// ========== FUNÇÕES DO MODAL ==========
async function saveModalEdit() {
  if (currentEditType === "material") {
    const quantidade = parseFloat(
      document.getElementById("editQuantidade").value
    );
    const estoqueMinimo = parseFloat(
      document.getElementById("editEstoqueMinimo").value
    );

    await updateDoc(doc(db, "materiais", currentEditItem.id), {
      quantidade: quantidade,
      estoqueMinimo: estoqueMinimo,
    });
    alert("Material atualizado!");
    renderMateriaisTab();
    loadDashboard();
  } else if (currentEditType === "movimentacao") {
    const tipo = document.getElementById("editTipo").value;
    const quantidade = parseFloat(
      document.getElementById("editQuantidade").value
    );
    const finalidade = document.getElementById("editFinalidade").value;

    await updateDoc(doc(db, "movimentacoes", currentEditItem.id), {
      tipo: tipo,
      quantidade: quantidade,
      finalidade: finalidade,
    });
    alert("Movimentação atualizada!");
    renderMovimentacoes();
    loadDashboard();
  }
  modal.style.display = "none";
}

// ========== CONFIGURAÇÃO DAS ABAS ==========
function setupTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".tab-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const tabId = btn.dataset.tab;
      document
        .querySelectorAll(".tab-content")
        .forEach((c) => c.classList.remove("active"));
      document
        .getElementById(`tab${tabId.charAt(0).toUpperCase() + tabId.slice(1)}`)
        .classList.add("active");

      if (tabId === "dashboard") loadDashboard();
      else if (tabId === "materiais") renderMateriaisTab();
      else if (tabId === "movimentacoes") renderMovimentacoes();
      else if (tabId === "moinho") renderMoinho();
      else if (tabId === "ferramentas") renderFerramentas();
      else if (tabId === "historico") renderHistorico();
      else if (tabId === "perfil") renderPerfil();
    });
  });
}

// ========== INICIALIZAÇÃO ==========
async function initializeApp(user, role) {
  currentUser = user;
  currentUserRole = role;

  userNameSpan.innerText = userExtraInfo.nome || user.email.split("@")[0];
  userRoleBadge.innerHTML = role === "professor" ? "👨‍🏫 Professor" : "👨‍🎓 Aluno";
  userTurnoDisplay.innerText = userExtraInfo.turno
    ? `Turno: ${userExtraInfo.turno}`
    : "";

  loginContainer.style.display = "none";
  appContainer.style.display = "block";

  if (role !== "professor") {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const allowedTabs = [
        "dashboard",
        "movimentacoes",
        "ferramentas",
        "historico",
        "perfil",
      ];
      if (!allowedTabs.includes(btn.dataset.tab)) {
        btn.style.display = "none";
      }
    });
  } else {
    document
      .querySelectorAll(".tab-btn")
      .forEach((btn) => (btn.style.display = "inline-flex"));
  }

  await seedInitialData();
  await loadDashboard();
  await renderMateriaisTab();
  await renderMovimentacoes();
  await renderMoinho();
  await renderFerramentas();
  await renderHistorico();
  await renderPerfil();
  setupTabs();
}

// ========== EVENTOS ==========
loginBtn.addEventListener("click", async () => {
  const email = document.getElementById("loginEmail").value;
  const pass = document.getElementById("loginPassword").value;
  const result = await loginUser(email, pass);

  if (result.success) {
    initializeApp(result.user, result.role);
  } else {
    alert("Erro no login: " + result.error);
  }
});

document.querySelectorAll(".demo-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("loginEmail").value = btn.dataset.email;
    document.getElementById("loginPassword").value = btn.dataset.pass;
    loginBtn.click();
  });
});

logoutBtn.addEventListener("click", async () => {
  await logoutUser();
  loginContainer.style.display = "block";
  appContainer.style.display = "none";
});

// Modal events
document
  .querySelector(".close-modal")
  ?.addEventListener("click", () => (modal.style.display = "none"));
document
  .getElementById("cancelModalBtn")
  ?.addEventListener("click", () => (modal.style.display = "none"));
document
  .getElementById("saveModalBtn")
  ?.addEventListener("click", saveModalEdit);
window.addEventListener("click", (e) => {
  if (e.target === modal) modal.style.display = "none";
});

// Auth observer
onAuthStateChange(async (state) => {
  if (state.isLoggedIn) {
    currentUser = state.user;
    currentUserRole = state.role;
    userExtraInfo.nome = state.extraInfo?.nome || "";
    userExtraInfo.turno = state.extraInfo?.turno || "";
    userExtraInfo.professorVinculado =
      state.extraInfo?.professorVinculado || "";
    await initializeApp(state.user, state.role);
  }
});
