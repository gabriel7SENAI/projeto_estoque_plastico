// ========== MOVIMENTAÇÕES ==========
export async function renderMovimentacoes() {
  try {
    const materiais = await getDocs(collection(db, "materiais"));
    let options = "";
    materiais.forEach((d) => {
      const data = d.data();
      options += `<option value="${d.id}" data-nome="${data.nome}" data-codigo="${data.codigo}" data-unidade="${data.unidade}" data-quantidade="${data.quantidade}">
                ${data.codigo} - ${data.nome} (${data.quantidade} ${data.unidade})
            </option>`;
    });

    const html = `
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-exchange-alt"></i>
                    <h3>Registrar Movimentação</h3>
                </div>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Material</label>
                        <select id="movMaterial">${options}</select>
                    </div>
                    <div class="form-group">
                        <label>Quantidade</label>
                        <input type="number" id="movQuantidade" step="any" placeholder="Quantidade">
                    </div>
                    <div class="form-group">
                        <label>Tipo</label>
                        <select id="movTipo">
                            <option value="retirada">🔻 Retirada</option>
                            <option value="devolucao">🔄 Devolução (intacto)</option>
                            <option value="devolucao_moinho">♻️ Devolução para Moinho</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Finalidade</label>
                        <input type="text" id="movFinalidade" placeholder="Ex: Projeto, manutenção...">
                    </div>
                </div>
                <button id="btnRegistrarMov" class="btn-primary" style="margin-top: 20px;">
                    <i class="fas fa-check"></i> Registrar Movimentação
                </button>
            </div>
            
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-history"></i>
                    <h3>Minhas Movimentações</h3>
                </div>
                <div class="table-container" id="minhasMovimentacoes">
                    Carregando...
                </div>
            </div>
        `;

    document.getElementById("tabMovimentacoes").innerHTML = html;

    document
      .getElementById("btnRegistrarMov")
      ?.addEventListener("click", registrarMovimentacao);
    await carregarMinhasMovimentacoes();
  } catch (error) {
    console.error("Erro:", error);
  }
}

async function registrarMovimentacao() {
  const matId = document.getElementById("movMaterial").value;
  const select = document.getElementById("movMaterial");
  const selectedOption = select.options[select.selectedIndex];
  const materialNome = selectedOption.dataset.nome;
  const materialCodigo = selectedOption.dataset.codigo;
  const unidade = selectedOption.dataset.unidade;
  let quantidade = parseFloat(document.getElementById("movQuantidade").value);
  const tipo = document.getElementById("movTipo").value;
  const finalidade = document.getElementById("movFinalidade").value;

  if (isNaN(quantidade) || quantidade <= 0) {
    alert("Quantidade inválida!");
    return;
  }

  const materialRef = doc(db, "materiais", matId);
  const matSnap = await getDoc(materialRef);
  const material = matSnap.data();

  let novoEstoque = material.quantidade;

  if (tipo === "retirada") {
    if (material.quantidade < quantidade) {
      alert(
        `Estoque insuficiente! Disponível: ${material.quantidade} ${unidade}`
      );
      return;
    }
    novoEstoque -= quantidade;
  } else {
    novoEstoque += quantidade;
  }

  await updateDoc(materialRef, { quantidade: novoEstoque });

  await addDoc(collection(db, "movimentacoes"), {
    usuarioId: currentUser.uid,
    usuarioNome: userExtraInfo.nome || currentUser.email,
    professorId:
      currentUserRole === "aluno"
        ? userExtraInfo.professorVinculado || "professor"
        : currentUser.uid,
    professorNome:
      currentUserRole === "aluno"
        ? userExtraInfo.professorVinculado || "Professor"
        : userExtraInfo.nome,
    materialId: matId,
    materialNome: materialNome,
    codigoMaterial: materialCodigo,
    unidade: unidade,
    tipo: tipo,
    quantidade: quantidade,
    dataHora: Timestamp.now(),
    finalidade: finalidade,
    turno: userExtraInfo.turno || "",
  });

  if (tipo === "devolucao_moinho") {
    const moinhoRef = doc(db, "moinho", "estoque");
    const moinhoData = (await getDoc(moinhoRef)).data();
    await updateDoc(moinhoRef, {
      materiaisReciclaveis:
        (moinhoData?.materiaisReciclaveis || 0) + quantidade,
      historico: [
        ...(moinhoData?.historico || []),
        {
          quantidade,
          data: Timestamp.now(),
          origem: "movimentacao",
          material: materialNome,
        },
      ],
    });
  }

  alert("Movimentação registrada com sucesso!");
  document.getElementById("movQuantidade").value = "";
  document.getElementById("movFinalidade").value = "";
  renderMovimentacoes();
  loadDashboard();
}

async function carregarMinhasMovimentacoes() {
  const movs = await getDocs(
    query(
      collection(db, "movimentacoes"),
      where("usuarioId", "==", currentUser.uid),
      orderBy("dataHora", "desc"),
      limit(20)
    )
  );

  let html = `<table><thead><tr><th>Material</th><th>Tipo</th><th>Quantidade</th><th>Finalidade</th><th>Data/Hora</th><th>Ações</th></tr></thead><tbody>`;
  movs.forEach((m) => {
    const data = m.data();
    html += `
            <tr>
                <td>${data.materialNome}</td>
                <td><span class="${
                  data.tipo === "retirada" ? "text-danger" : "text-success"
                }">${
      data.tipo === "retirada" ? "🔻 Retirada" : "🔄 Devolução"
    }</span></td>
                <td>${data.quantidade} ${data.unidade || ""}</td>
                <td>${data.finalidade || "-"}</td>
                <td>${data.dataHora?.toDate().toLocaleString() || ""}</td>
                <td><button class="btn-edit edit-mov" data-id="${
                  m.id
                }" data-tipo="${data.tipo}" data-quantidade="${
      data.quantidade
    }" data-finalidade="${
      data.finalidade || ""
    }"><i class="fas fa-edit"></i></button></td>
            </tr>
        `;
  });
  html += `</tbody></table>`;
  document.getElementById("minhasMovimentacoes").innerHTML = html;

  document.querySelectorAll(".edit-mov").forEach((btn) => {
    btn.addEventListener("click", () =>
      openEditMovimentacaoModal(
        btn.dataset.id,
        btn.dataset.tipo,
        btn.dataset.quantidade,
        btn.dataset.finalidade
      )
    );
  });
}

function openEditMovimentacaoModal(id, tipo, quantidade, finalidade) {
  currentEditItem = { id, tipo, quantidade, finalidade };
  currentEditType = "movimentacao";

  document.getElementById("modalTitle").innerHTML =
    '<i class="fas fa-edit"></i> Editar Movimentação';
  document.getElementById("modalBody").innerHTML = `
        <div class="form-group">
            <label>Tipo</label>
            <select id="editTipo">
                <option value="retirada" ${
                  tipo === "retirada" ? "selected" : ""
                }>Retirada</option>
                <option value="devolucao" ${
                  tipo === "devolucao" ? "selected" : ""
                }>Devolução</option>
                <option value="devolucao_moinho" ${
                  tipo === "devolucao_moinho" ? "selected" : ""
                }>Devolução para Moinho</option>
            </select>
        </div>
        <div class="form-group">
            <label>Quantidade</label>
            <input type="number" id="editQuantidade" value="${quantidade}" step="any">
        </div>
        <div class="form-group">
            <label>Finalidade</label>
            <input type="text" id="editFinalidade" value="${finalidade}">
        </div>
    `;
  modal.style.display = "block";
}
