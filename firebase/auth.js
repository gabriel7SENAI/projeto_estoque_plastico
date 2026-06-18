import { auth, db } from "./firebaseConfig.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

let currentUser = null;
let userRole = null;
let userExtraInfo = {
  nome: "",
  turno: "",
  professorVinculado: "",
  dataHoraLogin: null,
};

async function loginUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;
    userRole = email.includes("professor") ? "professor" : "aluno";
    await loadUserExtraInfo(user.uid);
    userExtraInfo.dataHoraLogin = new Date().toLocaleString();
    await saveUserExtraInfo(user.uid, {
      ultimoLogin: userExtraInfo.dataHoraLogin,
      role: userRole,
    });
    return { success: true, user, role: userRole };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function logoutUser() {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function loadUserExtraInfo(uid) {
  try {
    const docRef = doc(db, "usuarios", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      userExtraInfo = { ...userExtraInfo, ...docSnap.data() };
    }
    return userExtraInfo;
  } catch (error) {
    return userExtraInfo;
  }
}

async function saveUserExtraInfo(uid, data) {
  try {
    await setDoc(doc(db, "usuarios", uid), data, { merge: true });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function onAuthStateChange(callback) {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentUser = user;
      userRole = user.email.includes("professor") ? "professor" : "aluno";
      await loadUserExtraInfo(user.uid);
      callback({
        isLoggedIn: true,
        user,
        role: userRole,
        extraInfo: userExtraInfo,
      });
    } else {
      currentUser = null;
      userRole = null;
      callback({ isLoggedIn: false, user: null });
    }
  });
}

export {
  loginUser,
  logoutUser,
  onAuthStateChange,
  loadUserExtraInfo,
  saveUserExtraInfo,
  currentUser,
  userRole,
  userExtraInfo,
};
