(function () {
  const { createClient } = supabase;
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const BUCKET = 'pattern-pdfs';

  const STATUS_LABEL = { registered: '등록완료', in_progress: '뜨개중', done: '뜨개완료' };

  let state = {
    session: null,
    view: 'loading', // loading | auth | list | add | detail
    authMode: 'signin', // signin | signup
    patterns: [],
    filter: 'all',
    currentId: null,
    loadingPatterns: false,
    authError: '',
    formError: ''
  };

  const app = document.getElementById('app');

  function render() {
    app.innerHTML = '';
    if (state.view === 'loading') app.appendChild(renderLoading());
    else if (state.view === 'auth') app.appendChild(renderAuth());
    else if (state.view === 'list') app.appendChild(renderList());
    else if (state.view === 'add') app.appendChild(renderAdd());
    else if (state.view === 'detail') app.appendChild(renderDetail());
  }

  function renderLoading() {
    const d = document.createElement('div');
    d.className = 'loading';
    d.textContent = '불러오는 중...';
    return d;
  }

  function backLink(view) {
    const btn = document.createElement('button');
    btn.className = 'toplink';
    btn.textContent = '← 목록으로';
    btn.onclick = () => { state.view = view; render(); };
    return btn;
  }

  // ---------------- AUTH ----------------
  function renderAuth() {
    const wrap = document.createElement('div');
    wrap.style.paddingTop = '40px';

    const h = document.createElement('h1');
    h.textContent = '🧶 뜨개 도안 트래커';
    wrap.appendChild(h);

    const card = document.createElement('div');
    card.className = 'card';

    const toggle = document.createElement('div');
    toggle.className = 'auth-toggle';
    const inBtn = document.createElement('button');
    inBtn.className = 'btn' + (state.authMode === 'signin' ? '' : ' secondary');
    inBtn.textContent = '로그인';
    inBtn.onclick = () => { state.authMode = 'signin'; state.authError = ''; render(); };
    const upBtn = document.createElement('button');
    upBtn.className = 'btn' + (state.authMode === 'signup' ? '' : ' secondary');
    upBtn.textContent = '회원가입';
    upBtn.onclick = () => { state.authMode = 'signup'; state.authError = ''; render(); };
    toggle.appendChild(inBtn);
    toggle.appendChild(upBtn);
    card.appendChild(toggle);

    const emailLabel = document.createElement('label');
    emailLabel.textContent = '이메일';
    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.placeholder = 'you@example.com';
    const pwLabel = document.createElement('label');
    pwLabel.textContent = '비밀번호';
    const pwInput = document.createElement('input');
    pwInput.type = 'password';
    pwInput.placeholder = '6자 이상';

    card.appendChild(emailLabel);
    card.appendChild(emailInput);
    card.appendChild(pwLabel);
    card.appendChild(pwInput);

    if (state.authError) {
      const err = document.createElement('div');
      err.className = 'error';
      err.textContent = state.authError;
      card.appendChild(err);
    }

    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn block';
    submitBtn.style.marginTop = '14px';
    submitBtn.textContent = state.authMode === 'signin' ? '로그인' : '회원가입';
    submitBtn.onclick = async () => {
      const email = emailInput.value.trim();
      const pw = pwInput.value;
      if (!email || !pw) {
        state.authError = '이메일과 비밀번호를 입력해주세요.';
        render();
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = '처리 중...';
      try {
        if (state.authMode === 'signin') {
          const { error } = await client.auth.signInWithPassword({ email, password: pw });
          if (error) throw error;
        } else {
          const { error } = await client.auth.signUp({ email, password: pw });
          if (error) throw error;
          state.authMode = 'signin';
          state.authError = '';
          alert('가입 완료! 이메일 인증이 켜져있다면 받은 메일함을 확인한 뒤 로그인해주세요.');
        }
        state.authError = '';
      } catch (e) {
        state.authError = e.message || '오류가 발생했어요.';
      }
      render();
    };
    card.appendChild(submitBtn);
    wrap.appendChild(card);

    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = 'Supabase 인증을 사용합니다. config.js에 프로젝트 URL과 anon key를 입력했는지 확인해주세요.';
    wrap.appendChild(hint);

    return wrap;
  }

  // ---------------- LIST ----------------
  async function loadPatterns() {
    state.loadingPatterns = true;
    const { data, error } = await client
      .from('patterns')
      .select('*')
      .order('created_at', { ascending: false });
    state.loadingPatterns = false;
    if (error) {
      console.error(error);
      state.patterns = [];
      return;
    }
    state.patterns = data || [];
  }

  function renderList() {
    const wrap = document.createElement('div');

    const h = document.createElement('h1');
    const emailSpan = document.createElement('small');
    emailSpan.textContent = (state.session && state.session.user && state.session.user.email) || '';
    h.appendChild(document.createTextNode('🧶 내 도안 '));
    h.appendChild(emailSpan);
    wrap.appendChild(h);

    const topBtns = document.createElement('div');
    topBtns.className = 'btn-row';
    topBtns.style.marginBottom = '14px';
    const addBtn = document.createElement('button');
    addBtn.className = 'btn';
    addBtn.textContent = '+ 새 도안';
    addBtn.onclick = () => { state.view = 'add'; state.formError = ''; render(); };
    const outBtn = document.createElement('button');
    outBtn.className = 'btn secondary';
    outBtn.textContent = '로그아웃';
    outBtn.onclick = async () => { await client.auth.signOut(); };
    topBtns.appendChild(addBtn);
    topBtns.appendChild(outBtn);
    wrap.appendChild(topBtns);

    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    [['all', '전체'], ['registered', '등록완료'], ['in_progress', '뜨개중'], ['done', '뜨개완료']].forEach(([key, label]) => {
      const b = document.createElement('button');
      b.textContent = label;
      if (state.filter === key) b.classList.add('active');
      b.onclick = () => { state.filter = key; render(); };
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    if (state.loadingPatterns) {
      wrap.appendChild(renderLoading());
      return wrap;
    }

    const filtered = state.filter === 'all' ? state.patterns : state.patterns.filter(p => p.status === state.filter);

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = '표시할 도안이 없어요.';
      wrap.appendChild(empty);
    } else {
      filtered.forEach(p => wrap.appendChild(renderPatternItem(p)));
    }
    return wrap;
  }

  function renderPatternItem(p) {
    const item = document.createElement('div');
    item.className = 'pattern-item';
    item.onclick = () => { state.currentId = p.id; state.view = 'detail'; state.formError = ''; render(); };

    const top = document.createElement('div');
    top.className = 'top-row';
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = p.name;
    const badge = document.createElement('span');
    badge.className = 'badge ' + p.status;
    badge.textContent = STATUS_LABEL[p.status];
    top.appendChild(name);
    top.appendChild(badge);
    item.appendChild(top);

    if (p.status === 'in_progress' && p.total_rows) {
      const pct = Math.round((p.current_row / p.total_rows) * 100);
      const bar = document.createElement('div');
      bar.className = 'progress-bar';
      const fill = document.createElement('div');
      fill.className = 'progress-fill';
      fill.style.width = pct + '%';
      bar.appendChild(fill);
      item.appendChild(bar);
      const txt = document.createElement('div');
      txt.className = 'progress-text';
      txt.textContent = `${p.current_row} / ${p.total_rows}단 (${pct}%)`;
      item.appendChild(txt);
    }
    return item;
  }

  // ---------------- ADD ----------------
  function renderAdd() {
    const wrap = document.createElement('div');
    wrap.appendChild(backLink('list'));
    const h = document.createElement('h2');
    h.textContent = '새 도안 추가';
    wrap.appendChild(h);

    const card = document.createElement('div');
    card.className = 'card';

    const nameLabel = document.createElement('label');
    nameLabel.textContent = '도안 이름';
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = '예: 가디건 뒷판';
    card.appendChild(nameLabel);
    card.appendChild(nameInput);

    const fileLabel = document.createElement('label');
    fileLabel.textContent = '도안 PDF 파일';
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/pdf';
    card.appendChild(fileLabel);
    card.appendChild(fileInput);

    if (state.formError) {
      const err = document.createElement('div');
      err.className = 'error';
      err.textContent = state.formError;
      card.appendChild(err);
    }

    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn block';
    submitBtn.style.marginTop = '14px';
    submitBtn.textContent = '추가하기';
    submitBtn.onclick = async () => {
      const name = nameInput.value.trim();
      const file = fileInput.files[0];
      if (!name) { state.formError = '도안 이름을 입력해주세요.'; render(); return; }
      if (!file) { state.formError = 'PDF 파일을 선택해주세요.'; render(); return; }
      if (file.type !== 'application/pdf') { state.formError = 'PDF 파일만 업로드할 수 있어요.'; render(); return; }

      submitBtn.disabled = true;
      submitBtn.textContent = '업로드 중...';
      try {
        const userId = state.session.user.id;
        const path = `${userId}/${Date.now()}_${file.name}`;
        const { error: upErr } = await client.storage.from(BUCKET).upload(path, file);
        if (upErr) throw upErr;

        const { error: insErr } = await client.from('patterns').insert({
          user_id: userId,
          name,
          pdf_path: path,
          pdf_original_name: file.name,
          status: 'registered'
        });
        if (insErr) throw insErr;

        await loadPatterns();
        state.view = 'list';
        state.formError = '';
      } catch (e) {
        state.formError = e.message || '업로드 중 오류가 발생했어요.';
      }
      render();
    };
    card.appendChild(submitBtn);
    wrap.appendChild(card);
    return wrap;
  }

  // ---------------- DETAIL ----------------
  function renderDetail() {
    const p = state.patterns.find(x => x.id === state.currentId);
    const wrap = document.createElement('div');
    wrap.appendChild(backLink('list'));
    if (!p) {
      wrap.appendChild(document.createTextNode('도안을 찾을 수 없어요.'));
      return wrap;
    }

    const h = document.createElement('h2');
    h.textContent = p.name;
    wrap.appendChild(h);

    const card = document.createElement('div');
    card.className = 'card';

    const statusLabel = document.createElement('label');
    statusLabel.textContent = '상태';
    const statusToggle = document.createElement('div');
    statusToggle.className = 'status-toggle';
    ['registered', 'in_progress', 'done'].forEach(s => {
      const b = document.createElement('button');
      b.textContent = STATUS_LABEL[s];
      if (p.status === s) b.classList.add('active', s);
      b.onclick = async () => {
        p.status = s;
        await updatePattern(p.id, { status: s });
        render();
      };
      statusToggle.appendChild(b);
    });
    card.appendChild(statusLabel);
    card.appendChild(statusToggle);

    const pdfBtnRow = document.createElement('div');
    pdfBtnRow.className = 'btn-row';
    pdfBtnRow.style.marginTop = '14px';

    const viewBtn = document.createElement('button');
    viewBtn.className = 'btn secondary';
    viewBtn.textContent = '📄 PDF 보기';
    viewBtn.onclick = async () => {
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(p.pdf_path, 60 * 60);
      if (error) { alert('PDF를 여는 중 오류가 발생했어요: ' + error.message); return; }
      window.open(data.signedUrl, '_blank');
    };

    const renameBtn = document.createElement('button');
    renameBtn.className = 'btn secondary';
    renameBtn.textContent = '이름 수정';
    renameBtn.onclick = async () => {
      const newName = prompt('새 이름을 입력하세요', p.name);
      if (newName && newName.trim()) {
        p.name = newName.trim();
        await updatePattern(p.id, { name: p.name });
        render();
      }
    };

    const replaceInput = document.createElement('input');
    replaceInput.type = 'file';
    replaceInput.accept = 'application/pdf';
    replaceInput.style.display = 'none';
    replaceInput.onchange = async () => {
      const file = replaceInput.files[0];
      if (!file) return;
      const userId = state.session.user.id;
      const newPath = `${userId}/${Date.now()}_${file.name}`;
      const { error: upErr } = await client.storage.from(BUCKET).upload(newPath, file);
      if (upErr) { alert('업로드 실패: ' + upErr.message); return; }
      const oldPath = p.pdf_path;
      await client.storage.from(BUCKET).remove([oldPath]);
      p.pdf_path = newPath;
      p.pdf_original_name = file.name;
      await updatePattern(p.id, { pdf_path: newPath, pdf_original_name: file.name });
      render();
    };
    const replaceBtn = document.createElement('button');
    replaceBtn.className = 'btn secondary';
    replaceBtn.textContent = 'PDF 교체';
    replaceBtn.onclick = () => replaceInput.click();

    const delBtn = document.createElement('button');
    delBtn.className = 'btn danger';
    delBtn.textContent = '삭제';
    delBtn.onclick = async () => {
      if (!confirm('이 도안을 삭제할까요? PDF 파일도 함께 삭제됩니다.')) return;
      await client.storage.from(BUCKET).remove([p.pdf_path]);
      await client.from('patterns').delete().eq('id', p.id);
      await loadPatterns();
      state.view = 'list';
      render();
    };

    pdfBtnRow.appendChild(viewBtn);
    pdfBtnRow.appendChild(renameBtn);
    pdfBtnRow.appendChild(replaceBtn);
    pdfBtnRow.appendChild(delBtn);
    card.appendChild(pdfBtnRow);
    card.appendChild(replaceInput);
    wrap.appendChild(card);

    if (p.status === 'in_progress') {
      const progCard = document.createElement('div');
      progCard.className = 'card';

      const rowsLabel = document.createElement('label');
      rowsLabel.textContent = '총 단수';
      const rowsInput = document.createElement('input');
      rowsInput.type = 'number';
      rowsInput.min = '1';
      rowsInput.value = p.total_rows || '';
      rowsInput.placeholder = '예: 120';
      rowsInput.onchange = async () => {
        const val = Math.max(1, parseInt(rowsInput.value) || 1);
        p.total_rows = val;
        if (p.current_row > val) p.current_row = val;
        await updatePattern(p.id, { total_rows: val, current_row: p.current_row });
        render();
      };
      progCard.appendChild(rowsLabel);
      progCard.appendChild(rowsInput);

      const total = p.total_rows || 0;
      const counter = document.createElement('div');
      counter.className = 'counter';
      const minus = document.createElement('button');
      minus.className = 'btn secondary';
      minus.textContent = '−';
      minus.onclick = async () => {
        p.current_row = Math.max(0, p.current_row - 1);
        await updatePattern(p.id, { current_row: p.current_row });
        render();
      };
      const num = document.createElement('div');
      num.className = 'num';
      num.textContent = total ? `${p.current_row} / ${total}단` : `${p.current_row}단`;
      const plus = document.createElement('button');
      plus.className = 'btn';
      plus.textContent = '+';
      plus.onclick = async () => {
        p.current_row = total ? Math.min(total, p.current_row + 1) : p.current_row + 1;
        await updatePattern(p.id, { current_row: p.current_row });
        render();
      };
      counter.appendChild(minus);
      counter.appendChild(num);
      counter.appendChild(plus);
      progCard.appendChild(counter);

      if (total) {
        const pct = Math.round((p.current_row / total) * 100);
        const bar = document.createElement('div');
        bar.className = 'progress-bar';
        const fill = document.createElement('div');
        fill.className = 'progress-fill';
        fill.style.width = pct + '%';
        bar.appendChild(fill);
        progCard.appendChild(bar);
        const txt = document.createElement('div');
        txt.className = 'progress-text';
        txt.style.textAlign = 'center';
        txt.textContent = `진행률 ${pct}%`;
        progCard.appendChild(txt);
      }
      wrap.appendChild(progCard);
    }

    return wrap;
  }

  async function updatePattern(id, fields) {
    const { error } = await client.from('patterns').update(fields).eq('id', id);
    if (error) console.error(error);
  }

  // ---------------- AUTH STATE ----------------
  client.auth.onAuthStateChange(async (event, session) => {
    state.session = session;
    if (session) {
      if (state.view === 'loading' || state.view === 'auth') state.view = 'list';
      await loadPatterns();
    } else {
      state.view = 'auth';
      state.patterns = [];
    }
    render();
  });
})();
