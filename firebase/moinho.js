// ========== MOINHO ==========
export async function renderMoinho() {
  try {
    const moinhoRef = doc(db, "moinho", "estoque");
    const moinhoDoc = await getDoc(moinhoRef);
    const data = moinhoDoc.exists()
      ? moinhoDoc.data()
      : { materiaisReciclaveis: 0, capacidadeMax: 100, historico: [] };

    const percent = (data.materiaisReciclaveis / data.capacidadeMax) * 100;

    const html = `
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-recycle"></i>
                    <h3>Status do Moinho</h3>
                </div>
                <div style="background: ${
                  percent >= 100
                    ? "#fee2e2"
                    : percent >= 80
                    ? "#fef3c7"
                    : "#d1fae5"
                }; padding: 20px; border-radius: 16px; margin-bottom: 20px;">
                    <div style="font-size: 48px; font-weight: 800; margin-bottom: 8px;">${
                      data.materiaisReciclaveis
                    } kg</div>
                    <div>Capacidade máxima: ${data.capacidadeMax} kg</div>
                    <div style="width: 100%; background: #e2e8f0; border-radius: 10px; margin-top: 12px; overflow: hidden;">
                        <div style="width: ${Math.min(
                          percent,
                          100
                        )}%; background: ${
      percent >= 100 ? "#dc2626" : percent >= 80 ? "#f59e0b" : "#10b981"
    }; height: 8px; transition: width 0.3s;"></div>
                    </div>
                </div>
                
                <div class="form-grid">
                    <div class="form-group">
                        <label>Adicionar material reciclável (kg)</label>
                        <input type="number" id="addMoinhoKg" step="any" placeholder="Quantidade em kg">
                    </div>
                    <div class="form-group">
                        <label>Processar saída (kg)</label>
                        <input type="number" id="outMoinhoKg" step="any" placeholder="Quantidade em kg">
                    </div>
                </div>
                <div style="display: flex; gap: 12px; margin-top: 12px;">
                    <button id="btnAddMoinho" class="btn-primary"><i class="fas fa-plus"></i> Adicionar</button>
                    <button id="btnOutMoinho" class="btn-warning"><i class="fas fa-industry"></i> Processar Saída</button>
                </div>
            </div>
            
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-history"></i>
                    <h3>Histórico do Moinho</h3>
                </div>
                <div class="table-container">
                    <table>
                        <thead><tr><th>Data/Hora</th><th>Movimentação</th><th>Origem</th></tr></thead>
                        <tbody>
                            ${
                              data.historico
                                ?.slice()
                                .reverse()
                                .map(
                                  (h) => `
                                <tr>
                                    <td>${
                                      h.data?.toDate().toLocaleString() ||
                                      new Date().toLocaleString()
                                    }</td>
                                    <td>${
                                      h.quantidade
                                        ? `${h.quantidade > 0 ? "+" : ""}${
                                            h.quantidade
                                          } kg`
                                        : `${h.delta > 0 ? "+" : ""}${
                                            h.delta
                                          } kg`
                                    }</td>
                                    <td>${
                                      h.origem ||
                                      (h.tipo === "entrada"
                                        ? "Adição manual"
                                        : "Processamento")
                                    }</td>
                                </tr>
                            `
                                )
                                .join("") ||
                              '<tr><td colspan="3">Nenhum registro</td></tr>'
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    document.getElementById("tabMoinho").innerHTML = html;

    document
      .getElementById("btnAddMoinho")
      ?.addEventListener("click", async () => {
        let add = parseFloat(document.getElementById("addMoinhoKg").value);
        if (add > 0) {
          const snap = await getDoc(moinhoRef);
          const nova = (snap.data().materiaisReciclaveis || 0) + add;
          await updateDoc(moinhoRef, {
            materiaisReciclaveis: nova,
            historico: [
              ...(snap.data().historico || []),
              {
                delta: add,
                data: Timestamp.now(),
                origem: "Adição manual",
                tipo: "entrada",
              },
            ],
          });
          if (nova >= 100) alert("⚠️ Moinho atingiu capacidade máxima!");
          renderMoinho();
          loadDashboard();
        }
      });

    document
      .getElementById("btnOutMoinho")
      ?.addEventListener("click", async () => {
        let out = parseFloat(document.getElementById("outMoinhoKg").value);
        if (out > 0) {
          const snap = await getDoc(moinhoRef);
          const nova = Math.max(
            0,
            (snap.data().materiaisReciclaveis || 0) - out
          );
          await updateDoc(moinhoRef, {
            materiaisReciclaveis: nova,
            historico: [
              ...(snap.data().historico || []),
              {
                delta: -out,
                data: Timestamp.now(),
                origem: "Processamento",
                tipo: "saida",
              },
            ],
          });
          renderMoinho();
          loadDashboard();
        }
      });
  } catch (error) {
    console.error("Erro:", error);
  }
}
