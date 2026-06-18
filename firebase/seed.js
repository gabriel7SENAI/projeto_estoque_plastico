import { db } from "./firebaseConfig.js";
import {
  collection,
  getDocs,
  addDoc,
  doc,
  getDoc,
  setDoc,
  Timestamp,
} from "firebase/firestore";

// ========== SEED INICIAL ==========
export async function seedInitialData() {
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
