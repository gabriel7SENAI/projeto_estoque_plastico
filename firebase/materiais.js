// ========== MATERIAIS ==========
export async function renderMateriaisTab() {
  try {
    const materiais = await getDocs(collection(db, "materiais"));

    let html = `
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-plus-circle"></i>
                    <h3>${
                      currentUserRole === "professor"
                        ? "Cadastrar Novo Material"
                        : "Consultar Materiais"
                    }</h3>
                </div>
                ${
                  currentUserRole === "professor"
                    ? `
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Código</label>
                            <input type="text" id="newCodigo" placeholder="Ex: PL001">
                        </div>
                        <div class="form-group">
                            <label>Nome</label>
                            <input type="text" id="newNome" placeholder="Nome do material">
                        </div>
                        <div class="form-group">
                            <label>Marca</label>
                            <input type="text" id="newMarca" placeholder="Marca">
                        </div>
                        <div class="form-group">
                            <label>Quantidade</label>
                            <input type="number" id="newQuantidade" placeholder="Quantidade">
                        </div>
                        <div class="form-group">
                            <label>Unidade</label>
                            <select id="newUnidade">
                                <option value="kg">kg</option>
                                <option value="g">g</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Categoria</label>
                            <input type="text" id="newCategoria" placeholder="Categoria">
                        </div>
                        <div class="form-group">
                            <label>Estoque Mínimo</label>
                            <input type="number" id="newEstoqueMinimo" placeholder="Alerta abaixo deste valor">
                        </div>
                    </div>
                    <button id="btnAddMaterial" class="btn-primary" style="margin-top: 20px;">
                        <i class="fas fa-save"></i> Cadastrar Material
                    </button>
                `
                    : "<p>Consulte os materiais disponíveis abaixo:</p>"
                }
            </div>
            
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-search"></i>
                    <h3>Pesquisar Materiais</h3>
                </div>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Buscar por código ou nome</label>
                        <input type="text" id="searchMaterialInput" placeholder="Digite para buscar...">
                    </div>
                </div>
            </div>
            
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-list"></i>
                    <h3>Lista de Materiais</h3>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr><th>Código</th><th>Nome</th><th>Marca</th><th>Quantidade</th><th>Unidade</th><th>Categoria</th><th>Est. Mínimo</th>${
                              currentUserRole === "professor"
                                ? "<th>Ações</th>"
                                : ""
                            }</tr>
                        </thead>
                        <tbody id="materiaisTableBody">
                            ${materiais.docs
                              .map((doc) => {
                                const m = doc.data();
                                const isLow =
                                  m.quantidade <= (m.estoqueMinimo || 0);
                                return `
                                    <tr style="${
                                      isLow ? "background-color: #fee2e2;" : ""
                                    }" data-nome="${m.nome.toLowerCase()}" data-codigo="${m.codigo.toLowerCase()}">
                                        <td><strong>${m.codigo}</strong></td>
                                        <td>${m.nome}</td>
                                        <td>${m.marca || "-"}</td>
                                        <td style="font-weight: 600;">${
                                          m.quantidade
                                        }</td>
                                        <td>${m.unidade}</td>
                                        <td>${m.categoria || "-"}</td>
                                        <td>${m.estoqueMinimo || "-"}</td>
                                        ${
                                          currentUserRole === "professor"
                                            ? `
                                            <td>
                                                <button class="btn-edit edit-material" data-id="${doc.id}" data-nome="${m.nome}" data-quantidade="${m.quantidade}" data-estoque="${m.estoqueMinimo}">
                                                    <i class="fas fa-edit"></i> Editar
                                                </button>
                                                <button class="btn-danger delete-material" data-id="${doc.id}" data-nome="${m.nome}">
                                                    <i class="fas fa-trash"></i>
                                                </button>
                                            </td>
                                        `
                                            : ""
                                        }
                                    </tr>
                                `;
                              })
                              .join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    document.getElementById("tabMateriais").innerHTML = html;

    if (currentUserRole === "professor") {
      document
        .getElementById("btnAddMaterial")
        ?.addEventListener("click", addMaterial);
      document.querySelectorAll(".edit-material").forEach((btn) => {
        btn.addEventListener("click", () =>
          openEditMaterialModal(
            btn.dataset.id,
            btn.dataset.nome,
            btn.dataset.quantidade,
            btn.dataset.estoque
          )
        );
      });
      document.querySelectorAll(".delete-material").forEach((btn) => {
        btn.addEventListener("click", () =>
          deleteMaterial(btn.dataset.id, btn.dataset.nome)
        );
      });
    }

    document
      .getElementById("searchMaterialInput")
      ?.addEventListener("input", (e) => {
        const term = e.target.value.toLowerCase();
        const rows = document.querySelectorAll("#materiaisTableBody tr");
        rows.forEach((row) => {
          const nome = row.dataset.nome || "";
          const codigo = row.dataset.codigo || "";
          row.style.display =
            nome.includes(term) || codigo.includes(term) ? "" : "none";
        });
      });
  } catch (error) {
    console.error("Erro:", error);
  }
}

async function addMaterial() {
  const codigo = document.getElementById("newCodigo").value;
  const nome = document.getElementById("newNome").value;
  const marca = document.getElementById("newMarca").value;
  const quantidade = parseFloat(document.getElementById("newQuantidade").value);
  const unidade = document.getElementById("newUnidade").value;
  const categoria = document.getElementById("newCategoria").value;
  const estoqueMinimo = parseFloat(
    document.getElementById("newEstoqueMinimo").value
  );

  if (!codigo || !nome || isNaN(quantidade)) {
    alert("Preencha todos os campos obrigatórios!");
    return;
  }

  await addDoc(collection(db, "materiais"), {
    codigo,
    nome,
    marca,
    quantidade,
    unidade,
    categoria,
    estoqueMinimo: estoqueMinimo || 0,
    observacoes: "",
    createdAt: Timestamp.now(),
  });

  alert("Material cadastrado com sucesso!");
  renderMateriaisTab();
  loadDashboard();
}

function openEditMaterialModal(id, nome, quantidade, estoqueMinimo) {
  currentEditItem = { id, nome, quantidade, estoqueMinimo };
  currentEditType = "material";

  document.getElementById("modalTitle").innerHTML =
    '<i class="fas fa-edit"></i> Editar Material';
  document.getElementById("modalBody").innerHTML = `
        <div class="form-group">
            <label>Nome</label>
            <input type="text" id="editNome" value="${nome}" readonly style="background:#f1f5f9;">
        </div>
        <div class="form-group">
            <label>Quantidade Atual</label>
            <input type="number" id="editQuantidade" value="${quantidade}" step="any">
        </div>
        <div class="form-group">
            <label>Estoque Mínimo</label>
            <input type="number" id="editEstoqueMinimo" value="${
              estoqueMinimo || 0
            }">
        </div>
    `;
  modal.style.display = "block";
}

async function deleteMaterial(id, nome) {
  if (confirm(`Tem certeza que deseja excluir o material "${nome}"?`)) {
    await deleteDoc(doc(db, "materiais", id));
    alert("Material excluído!");
    renderMateriaisTab();
    loadDashboard();
  }
}
