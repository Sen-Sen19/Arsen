// ===== Canvas & Grid =====
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const bgColorInput = document.getElementById('bgColor');
const gridCheckbox = document.getElementById('showGrid');
const gridCountInput = document.getElementById('gridCount');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight - 60;

// ===== Global State =====
let elementsOnCanvas = [];    // All shapes on canvas
let selectedElement = null;   // Currently selected element
let currentTool = null;       // Selected tool type
let handleSize = 10;          // Size of resize/rotate handles

// ===== Utility Functions =====
function hexToRgb(hex) {
  hex = hex.replace('#','');
  const bigint = parseInt(hex,16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}

function invertAndLighten(rgb, factor = 0.4){
  return `rgba(${Math.round((255 - rgb[0])*factor)}, ${Math.round((255 - rgb[1])*factor)}, ${Math.round((255 - rgb[2])*factor)}, 0.5)`;
}

// ===== Grid Drawing =====
function drawGrid(){
  if(!gridCheckbox.checked) return;

  const divisions = parseInt(gridCountInput.value) || 20;
  const width = canvas.width / (window.devicePixelRatio || 1);
  const height = canvas.height / (window.devicePixelRatio || 1);
  const stepX = width / divisions;
  const stepY = height / divisions;

  ctx.strokeStyle = invertAndLighten(hexToRgb(bgColorInput.value));
  ctx.lineWidth = 1;

  for(let x = 0; x <= width; x += stepX){
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
    ctx.stroke();
  }
  for(let y = 0; y <= height; y += stepY){
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
    ctx.stroke();
  }
}

// ===== Element Drawing =====
function drawElement(el){
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.rotate(el.rotation || 0);
  ctx.fillStyle = el.color || '#7dd3fc';

  switch(el.type){
    case 'circle':
      ctx.beginPath();
      ctx.ellipse(0, 0, el.width/2, el.height/2, 0, 0, Math.PI*2);
      ctx.fill();
      break;
    case 'square':
      ctx.fillRect(-el.width/2, -el.height/2, el.width, el.height);
      break;
    default:
      ctx.fillRect(-el.width/2, -el.height/2, el.width, el.height);
  }
  ctx.restore();
}

// ===== Main Canvas Draw =====
function drawCanvas(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawGrid();
  for(const el of elementsOnCanvas){
    drawElement(el);
  }
}

// ===== Event Listeners =====
bgColorInput.addEventListener('input', e => {
  canvas.style.background = e.target.value;
  drawCanvas();
});
gridCheckbox.addEventListener('change', drawCanvas);
gridCountInput.addEventListener('input', () => setTimeout(drawCanvas, 150));

// ===== Add Elements =====
document.querySelectorAll('#elementsPanel button').forEach(btn => {
  btn.addEventListener('click', () => {
    currentTool = btn.dataset.element;
    const el = {
      type: currentTool,
      x: canvas.width / 2,
      y: canvas.height / 2,
      width: 50,
      height: 50,
      color: '#7dd3fc',
      rotation: 0
    };
    elementsOnCanvas.push(el);
    selectedElement = el; // select newly added element
    drawCanvas();
  });
});

// ===== Initial Draw =====
drawCanvas();
