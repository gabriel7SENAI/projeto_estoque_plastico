// ========== HISTÓRICO ==========
export async function renderHistorico() {
  try {
    const historico = await getDocs(
      query(
        collection(db, "movimentacoes"),
        orderBy("dataHora", "desc"),
        limit(100)
      )
    );

    let html = `
            <div class="form-card">
                <div class="form-title">
                    <i class="fas fa-history"></i>
                    <h3>Histórico Completo</h3>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr><th>Data/Hora</th><th>Usuário</th><th>Professor</th><th>Material</th><th>Tipo</th><th>Quantidade</th><th>Finalidade</th><th>Turno</th></tr>
                        </thead>
                        <tbody>
                            ${
                              historico.docs
                                .map((doc) => {
                                  const h = doc.data();
                                  return `
                                    <tr>
                                        <td>${
                                          h.dataHora
                                            ?.toDate()
                                            .toLocaleString() || ""
                                        }</td>
                                        <td>${h.usuarioNome || h.usuarioId}</td>
                                        <td>${h.professorNome || "-"}</td>
                                        <td>${h.materialNome}</td>
                                        <td><span class="${
                                          h.tipo === "retirada"
                                            ? "text-danger"
                                            : "text-success"
                                        }">${
                                    h.tipo === "retirada"
                                      ? "Retirada"
                                      : "Devolução"
                                  }</span></td>
                                        <td>${h.quantidade} ${
                                    h.unidade || ""
                                  }</td>
                                        <td>${h.finalidade || "-"}</td>
                                        <td>${h.turno || "-"}</td>
                                    </tr>
                                `;
                                })
                                .join("") ||
                              '<tr><td colspan="8">Nenhum registro</td></tr>'
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    document.getElementById("tabHistorico").innerHTML = html;
  } catch (error) {
    console.error("Erro:", error);
  }
}
