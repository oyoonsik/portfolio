(() => {
  const demo = document.getElementById('wedding-demo');
  const trigger = document.getElementById('show-demo');
  const action = document.getElementById('try-upload');
  const status = document.getElementById('sample-status');
  const file = document.getElementById('sample-file');
  function showSample(registered) {
    file.textContent = registered ? 'wedding-sample.jpg' : '—';
    status.textContent = registered ? '접수 완료' : '대기 중';
    status.classList.toggle('done', registered);
    action.textContent = registered ? '다시 해보기' : '예시 사진 등록해 보기';
  }
  trigger.onclick = () => {
    showSample(false);
    demo.showModal();
  };
  action.onclick = () => showSample(!status.classList.contains('done'));
})();
