// ========== DASHBOARD ==========
export async function loadDashboard() {
  if (!currentUser) return;

  try {
    const materiais = await getDocs(collection(db, "materiais"));
    let totalItens = 0,
      totalQuantidade = 0,
      baixoEstoque = 0,
      excessoEstoque = 0;
    const alertasList = [];

    materiais.forEach((doc) => {
      totalItens++;
      const data = doc.data();
      totalQuantidade += data.quantidade;
      if (data.quantidade <= (data.estoqueMinimo || 0)) {
        baixoEstoque++;
        alertasList.push({
          tipo: "baixo",
          material: data.nome,
          quantidade: data.quantidade,
          minimo: data.estoqueMinimo,
        });
      }
      if (data.quantidade > 100) {
        excessoEstoque++;
        alertasList.push({
          tipo: "excesso",
          material: data.nome,
          quantidade: data.quantidade,
        });
      }
    });

    const ferramentas = await getDocs(collection(db, "ferramentas"));
    let ferramentasEmUso = 0;
    ferramentas.forEach((f) => {
      if (f.data().emUso) ferramentasEmUso++;
    });

    const moinhoDoc = await getDoc(doc(db, "moinho", "estoque"));
    const moinhoData = moinhoDoc.exists()
      ? moinhoDoc.data()
      : { materiaisReciclaveis: 0, capacidadeMax: 100 };

    if (moinhoData.materiaisReciclaveis >= moinhoData.capacidadeMax) {
      alertasList.push({
        tipo: "moinho",
        mensagem: "Moinho atingiu capacidade máxima!",
      });
    } else if (
      moinhoData.materiaisReciclaveis >=
      moinhoData.capacidadeMax * 0.8
    ) {
      alertasList.push({
        tipo: "moinho",
        mensagem: "Moinho próximo da capacidade máxima!",
      });
    }

    const ultimasMov = await getDocs(
      query(
        collection(db, "movimentacoes"),
        orderBy("dataHora", "desc"),
        limit(5)
      )
    );
    const ultimasList = [];
    ultimasMov.forEach((m) => ultimasList.push(m.data()));

    const html = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-boxes"></i></div>
                    <h3>Total de Materiais</h3>
                    <div class="stat-value">${totalItens}</div>
                    <div class="stat-trend">${totalQuantidade} unidades em estoque</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-exclamation-triangle"></i></div>
                    <h3>Estoque Baixo</h3>
                    <div class="stat-value">${baixoEstoque}</div>
                    <div class="stat-trend">Materiais abaixo do mínimo</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-chart-line"></i></div>
                    <h3>Excesso de Estoque</h3>
                    <div class="stat-value">${excessoEstoque}</div>
                    <div class="stat-trend">Materiais acima do recomendado</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-tools"></i></div>
                    <h3>Ferramentas em Uso</h3>
                    <div class="stat-value">${ferramentasEmUso}</div>
                    <div class="stat-trend">${
                      ferramentas.size - ferramentasEmUso
                    } disponíveis</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-recycle"></i></div>
                    <h3>Moinho</h3>
                    <div class="stat-value">${
                      moinhoData.materiaisReciclaveis
                    } kg</div>
                    <div class="stat-trend">Capacidade: ${
                      moinhoData.capacidadeMax
                    } kg</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-calendar"></i></div>
                    <h3>Hoje</h3>
                    <div class="stat-value">${new Date().toLocaleDateString()}</div>
                    <div class="stat-trend">${new Date().toLocaleTimeString()}</div>
                </div>
            </div>
            
            ${
              alertasList.length > 0
                ? `
                <div class="alert-list">
                    <h3 style="margin-bottom: 12px;"><i class="fas fa-bell"></i> Alertas do Sistema</h3>
                    ${alertasList
                      .map((a) => {
                        if (a.tipo === "baixo") {
                          return `<div class="alert-item"><i class="fas fa-exclamation-circle"></i> ${a.material} está abaixo do estoque mínimo (${a.quantidade}/${a.minimo})</div>`;
                        } else if (a.tipo === "excesso") {
                          return `<div class="alert-item"><i class="fas fa-arrow-up"></i> ${a.material} está em quantidade excessiva (${a.quantidade})</div>`;
                        } else {
                          return `<div class="alert-item"><i class="fas fa-industry"></i> ${a.mensagem}</div>`;
                        }
                      })
                      .join("")}
                </div>
            `
                : ""
            }
            
            <div class="form-card" style="margin-top: 24px;">
                <div class="form-title">
                    <i class="fas fa-history"></i>
                    <h3>Últimas Movimentações</h3>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr><th>Material</th><th>Tipo</th><th>Quantidade</th><th>Usuário</th><th>Data/Hora</th></tr>
                        </thead>
                        <tbody>
                            ${
                              ultimasList
                                .map(
                                  (m) => `
                                <tr>
                                    <td>${m.materialNome}</td>
                                    <td><span class="${
                                      m.tipo === "retirada"
                                        ? "text-danger"
                                        : "text-success"
                                    }">${
                                    m.tipo === "retirada"
                                      ? "🔻 Retirada"
                                      : "🔄 Devolução"
                                  }</span></td>
                                    <td>${m.quantidade} ${m.unidade || ""}</td>
                                    <td>${m.usuarioNome || m.usuarioId}</td>
                                    <td>${
                                      m.dataHora?.toDate().toLocaleString() ||
                                      ""
                                    }</td>
                                </tr>
                            `
                                )
                                .join("") ||
                              '<tr><td colspan="5">Nenhuma movimentação registrada</td></tr>'
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    document.getElementById("tabDashboard").innerHTML = html;
  } catch (error) {
    console.error("Erro ao carregar dashboard:", error);
  }
}
