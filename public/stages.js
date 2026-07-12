const STAGES = [
  {key:'processing', title:'Заказ обрабатывается', hint:'Проверяем детали заказа'},
  {key:'accepted',   title:'Заказ принят',          hint:'Заказ подтверждён'},
  {key:'cooking',    title:'Заказ готовится',       hint:'Собираем ваш заказ'},
  {key:'ready',      title:'Заказ готов',           hint:'Ожидает отправки'},
  {key:'loaded',     title:'Заказ загружен',        hint:'В машине курьера'},
  {key:'onway',      title:'Заказ выехал',          hint:'Курьер в пути к вам'},
  {key:'eta',        title:'Заказ приедет через',   hint:'', etaStage:true},
  {key:'delivered',  title:'Заказ доставлен',       hint:'Заказ у вас — приятного аппетита'},
  {key:'review',     title:'Оставьте отзыв',        hint:'Расскажите, как всё прошло', reviewStage:true},
];

function svgCheck(){
  return '<svg viewBox="0 0 24 24" fill="none"><path d="M4 12l5 5L20 6" stroke="#3ecf8e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function starSvg(filled){
  return `<svg class="star ${filled?'on':''}" viewBox="0 0 24 24" fill="${filled?'#ffb020':'none'}" stroke="#ffb020" stroke-width="1.5" data-star>
    <path d="M12 2.5l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.6l-6.1 3.3 1.5-6.8-5.2-4.6 6.9-.7L12 2.5z" stroke-linejoin="round"/>
  </svg>`;
}
function escapeHtml(str){
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
