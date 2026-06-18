// ========== FERRAMENTAS ==========
export async function renderFerramentas() {
  try {
    const ferramentas = await getDocs(collection(db, "ferramentas"));

    let html = `
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-tools"></i>
                    <h3>Controle de Ferramentas</h3>
                </div>
                ${
                  currentUserRole === "professor"
                    ? `
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Código</label>
                            <input type="text" id="newFerramentaCodigo" placeholder="Ex: F001">
                        </div>
                        <div class="form-group">
                            <label>Nome</label>
                            <input type="text" id="newFerramentaNome" placeholder="Nome da ferramenta">
                        </div>
                        <div class="form-group">
                            <label>Estado</label>
                            <select id="newFerramentaEstado">
                                <option value="Ótimo">Ótimo</option>
                                <option value="Bom">Bom</option>
                                <option value="Regular">Regular</option>
                                <option value="Ruim">Ruim</option>
                            </select>
                        </div>
                    </div>
                    <button id="btnAddFerramenta" class="btn-primary" style="margin-top: 20px;">
                        <i class="fas fa-plus"></i> Cadastrar Ferramenta
                    </button>
                `
                    : ""
                }
            </div>
            
            <div class="form-card">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr><th>Código</th><th>Nome</th><th>Estado</th><th>Status</th><th>Utilizado Por</th><th>Ações</th></tr>
                        </thead>
                        <tbody>
                            ${ferramentas.docs
                              .map((f) => {
                                const data = f.data();
                                return `
                                    <tr>
                                        <td>${data.codigo}</td>
                                        <td>${data.nome}</td>
                                        <td>${data.estado}</td>
                                        <td><span class="${
                                          data.emUso
                                            ? "text-danger"
                                            : "text-success"
                                        }">${
                                  data.emUso ? "🔴 Em uso" : "🟢 Disponível"
                                }</span></td>
                                        <td>${data.utilizadoPor || "-"}</td>
                                        <td>
                                            ${
                                              !data.emUso
                                                ? `<button class="btn-primary usar-ferramenta" data-id="${f.id}" data-nome="${data.nome}"><i class="fas fa-sign-out-alt"></i> Retirar</button>`
                                                : `<button class="btn-warning devolver-ferramenta" data-id="${f.id}" data-nome="${data.nome}"><i class="fas fa-undo-alt"></i> Devolver</button>`
                                            }
                                            ${
                                              currentUserRole === "professor"
                                                ? `<button class="btn-danger delete-ferramenta" data-id="${f.id}" data-nome="${data.nome}"><i class="fas fa-trash"></i></button>`
                                                : ""
                                            }
                                        </td>
                                    </tr>
                                `;
                              })
                              .join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    document.getElementById("tabFerramentas").innerHTML = html;

    if (currentUserRole === "professor") {
      document
        .getElementById("btnAddFerramenta")
        ?.addEventListener("click", addFerramenta);
      document.querySelectorAll(".delete-ferramenta").forEach((btn) => {
        btn.addEventListener("click", () =>
          deleteFerramenta(btn.dataset.id, btn.dataset.nome)
        );
      });
    }

    document.querySelectorAll(".usar-ferramenta").forEach((btn) => {
      btn.addEventListener("click", () =>
        usarFerramenta(btn.dataset.id, btn.dataset.nome)
      );
    });

    document.querySelectorAll(".devolver-ferramenta").forEach((btn) => {
      btn.addEventListener("click", () =>
        devolverFerramenta(btn.dataset.id, btn.dataset.nome)
      );
    });
  } catch (error) {
    console.error("Erro:", error);
  }
}

async function addFerramenta() {
  const codigo = document.getElementById("newFerramentaCodigo").value;
  const nome = document.getElementById("newFerramentaNome").value;
  const estado = document.getElementById("newFerramentaEstado").value;

  if (!codigo || !nome) {
    alert("Preencha código e nome!");
    return;
  }

  await addDoc(collection(db, "ferramentas"), {
    codigo,
    nome,
    estado,
    quantidade: 1,
    emUso: false,
    utilizadoPor: null,
  });

  alert("Ferramenta cadastrada!");
  renderFerramentas();
}

async function usarFerramenta(id, nome) {
  if (confirm(`Deseja retirar a ferramenta "${nome}"?`)) {
    await updateDoc(doc(db, "ferramentas", id), {
      emUso: true,
      utilizadoPor: userExtraInfo.nome || currentUser.email,
      dataRetirada: Timestamp.now(),
    });
    alert(`Ferramenta "${nome}" retirada com sucesso!`);
    renderFerramentas();
    loadDashboard();
  }
}

async function devolverFerramenta(id, nome) {
  if (confirm(`Deseja devolver a ferramenta "${nome}"?`)) {
    await updateDoc(doc(db, "ferramentas", id), {
      emUso: false,
      utilizadoPor: null,
      dataDevolucao: Timestamp.now(),
    });
    alert(`Ferramenta "${nome}" devolvida!`);
    renderFerramentas();
    loadDashboard();
  }
}

async function deleteFerramenta(id, nome) {
  if (confirm(`Excluir ferramenta "${nome}"?`)) {
    await deleteDoc(doc(db, "ferramentas", id));
    alert("Ferramenta excluída!");
    renderFerramentas();
  }
}
