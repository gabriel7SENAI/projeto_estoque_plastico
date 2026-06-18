// ========== PERFIL ==========
export async function renderPerfil() {
  const html = `
        <div class="form-card">
            <div class="form-title">
                <i class="fas fa-user-circle"></i>
                <h3>Meu Perfil</h3>
            </div>
            <div class="form-grid">
                <div class="form-group">
                    <label><i class="fas fa-user"></i> Nome completo</label>
                    <input type="text" id="perfilNome" value="${
                      userExtraInfo.nome || ""
                    }" placeholder="Seu nome completo">
                </div>
                <div class="form-group">
                    <label><i class="fas fa-clock"></i> Turno</label>
                    <select id="perfilTurno">
                        <option value="Matutino" ${
                          userExtraInfo.turno === "Matutino" ? "selected" : ""
                        }>🌅 Matutino (07:00 - 12:00)</option>
                        <option value="Vespertino" ${
                          userExtraInfo.turno === "Vespertino" ? "selected" : ""
                        }>☀️ Vespertino (13:00 - 18:00)</option>
                        <option value="Noturno" ${
                          userExtraInfo.turno === "Noturno" ? "selected" : ""
                        }>🌙 Noturno (19:00 - 22:00)</option>
                    </select>
                </div>
                ${
                  currentUserRole === "aluno"
                    ? `
                    <div class="form-group">
                        <label><i class="fas fa-chalkboard-user"></i> Professor Vinculado</label>
                        <input type="text" id="perfilProfessor" value="${
                          userExtraInfo.professorVinculado || ""
                        }" placeholder="Email do professor responsável">
                    </div>
                `
                    : ""
                }
                <div class="form-group">
                    <label><i class="fas fa-envelope"></i> Email</label>
                    <input type="email" value="${
                      currentUser?.email || ""
                    }" readonly style="background:#f1f5f9;">
                </div>
            </div>
            <button id="btnSalvarPerfil" class="btn-primary" style="margin-top: 20px;">
                <i class="fas fa-save"></i> Salvar Informações
            </button>
        </div>
        
        <div class="form-card">
            <div class="form-title">
                <i class="fas fa-info-circle"></i>
                <h3>Informações do Sistema</h3>
            </div>
            <div class="form-grid">
                <div class="form-group">
                    <label>Último Login</label>
                    <input type="text" value="${
                      userExtraInfo.ultimoLogin || new Date().toLocaleString()
                    }" readonly>
                </div>
                <div class="form-group">
                    <label>Data/Hora Atual</label>
                    <input type="text" id="currentDateTime" readonly>
                </div>
                <div class="form-group">
                    <label>Tipo de Usuário</label>
                    <input type="text" value="${
                      currentUserRole === "professor" ? "Professor" : "Aluno"
                    }" readonly>
                </div>
            </div>
        </div>
    `;

  document.getElementById("tabPerfil").innerHTML = html;

  // Atualizar data/hora atual
  document.getElementById("currentDateTime").value =
    new Date().toLocaleString();
  setInterval(() => {
    document.getElementById("currentDateTime").value =
      new Date().toLocaleString();
  }, 1000);

  document
    .getElementById("btnSalvarPerfil")
    ?.addEventListener("click", async () => {
      const nome = document.getElementById("perfilNome").value;
      const turno = document.getElementById("perfilTurno").value;
      const professorVinculado =
        currentUserRole === "aluno"
          ? document.getElementById("perfilProfessor")?.value
          : "";

      await saveUserExtraInfo(currentUser.uid, {
        nome,
        turno,
        professorVinculado,
        email: currentUser.email,
        updatedAt: Timestamp.now(),
      });

      userExtraInfo.nome = nome;
      userExtraInfo.turno = turno;
      userExtraInfo.professorVinculado = professorVinculado;

      userNameSpan.innerText = nome || currentUser.email.split("@")[0];
      userTurnoDisplay.innerText = turno ? `Turno: ${turno}` : "";

      alert("Perfil atualizado com sucesso!");
      renderPerfil();
    });
}
