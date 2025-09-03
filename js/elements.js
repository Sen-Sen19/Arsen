// ===== Elements Panel =====
const elementsBtn = document.getElementById('elementsBtn');
const elementsPanel = document.getElementById('elementsPanel');


// ===== Global State (reuse from background_grid.js) =====
let activeHandle = null;
let aspectRatio = 1;

let isResizing = false;
let isRotating = false;

const handles = ['nw','n','ne','e','se','s','sw','w'];

// ===== Toggle Panels =====
function togglePanel(button, panel) {
  const isOpen = panel.style.display === 'flex';
  elementsPanel.style.display = 'none';
  appearancePanel.style.display = 'none';
  if (!isOpen) {
    const rect = button.getBoundingClientRect();
    panel.style.top = rect.bottom + 5 + 'px';
    panel.style.left = rect.left + 'px';
    if (panel.getBoundingClientRect().right > window.innerWidth) {
      panel.style.left = (window.innerWidth - panel.offsetWidth - 10) + 'px';
    }
    panel.style.display = 'flex';
  }
}

elementsBtn.addEventListener('click', e => { 
  e.stopPropagation(); 
  togglePanel(elementsBtn, elementsPanel); 
});
appearanceBtn.addEventListener('click', e => { 
  e.stopPropagation(); 
  togglePanel(appearanceBtn, appearancePanel); 
});
document.addEventListener('click', () => { 
  elementsPanel.style.display = 'none'; 
  appearancePanel.style.display = 'none'; 
});

// ===== Draw Handles =====
function drawHandles(el) {
  const cos = Math.cos(el.rotation);
  const sin = Math.sin(el.rotation);
  const positions = {
    nw: [-el.width/2, -el.height/2],
    n:  [0, -el.height/2],
    ne: [el.width/2, -el.height/2],
    e:  [el.width/2, 0],
    se: [el.width/2, el.height/2],
    s:  [0, el.height/2],
    sw: [-el.width/2, el.height/2],
    w:  [-el.width/2, 0],
    rot: [0, -el.height/2 - 20]
  };

  ctx.fillStyle = '#fff';
  for (const key in positions) {
    const [x0, y0] = positions[key];
    const hx = x0 * cos - y0 * sin + el.x;
    const hy = x0 * sin + y0 * cos + el.y;

    if (key === 'rot') {
      ctx.beginPath();
      ctx.arc(hx, hy, handleSize/1.5, 0, Math.PI*2);
      ctx.fill();
    } else {
      ctx.fillRect(hx - handleSize/2, hy - handleSize/2, handleSize, handleSize);
    }

    positions[key] = [hx, hy];
  }
  return positions;
}

// ===== Utilities =====
function toLocalCoords(px, py, el) {
  const dx = px - el.x;
  const dy = py - el.y;
  const cos = Math.cos(-el.rotation);
  const sin = Math.sin(-el.rotation);
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
}

// ===== Mouse Events =====
canvas.addEventListener('mousedown', e => {
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  selectedElement = null;
  activeHandle = null;
  isDragging = isResizing = isRotating = false;

  for (let i = elementsOnCanvas.length - 1; i >= 0; i--) {
    const el = elementsOnCanvas[i];
    const handlePositions = drawHandles(el);

    for (const key in handlePositions) {
      const [hx, hy] = handlePositions[key];
      if (mouseX > hx - handleSize/2 && mouseX < hx + handleSize/2 &&
          mouseY > hy - handleSize/2 && mouseY < hy + handleSize/2) {
        selectedElement = el;
        if (key === 'rot') isRotating = true;
        else { isResizing = true; activeHandle = key; aspectRatio = el.width / el.height; }
        return;
      }
    }

    const local = toLocalCoords(mouseX, mouseY, el);
    if (local.x > -el.width/2 && local.x < el.width/2 &&
        local.y > -el.height/2 && local.y < el.height/2) {
      selectedElement = el;
      isDragging = true;
      dragOffsetX = local.x;
      dragOffsetY = local.y;
      return;
    }
  }
  drawCanvas();
});

canvas.addEventListener('mousemove', e => {
  if (!selectedElement) return;
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  // Drag
  if (isDragging) {
    const cos = Math.cos(selectedElement.rotation);
    const sin = Math.sin(selectedElement.rotation);
    selectedElement.x = mouseX - (dragOffsetX * cos - dragOffsetY * sin);
    selectedElement.y = mouseY - (dragOffsetX * sin + dragOffsetY * cos);
    drawCanvas();
    return;
  }

  // Rotate
  if (isRotating) {
    const dx = mouseX - selectedElement.x;
    const dy = mouseY - selectedElement.y;
    selectedElement.rotation = Math.atan2(dy, dx) + Math.PI/2;
    drawCanvas();
    return;
  }

  // Resize
  if (isResizing && activeHandle) {
    const dx = mouseX - selectedElement.x;
    const dy = mouseY - selectedElement.y;
    const cos = Math.cos(-selectedElement.rotation);
    const sin = Math.sin(-selectedElement.rotation);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;

    let newWidth = selectedElement.width;
    let newHeight = selectedElement.height;
    let offsetX = 0;
    let offsetY = 0;
    const maintainAspect = !e.shiftKey;

    switch(activeHandle){
      case 'e':
        newWidth = Math.max(10, localX + selectedElement.width/2);
        if (maintainAspect) newHeight = newWidth / aspectRatio;
        break;
      case 'w':
        newWidth = Math.max(10, selectedElement.width/2 - localX);
        offsetX = selectedElement.width/2 - newWidth/2;
        if (maintainAspect) newHeight = newWidth / aspectRatio;
        break;
      case 's':
        newHeight = Math.max(10, localY + selectedElement.height/2);
        if (maintainAspect) newWidth = newHeight * aspectRatio;
        break;
      case 'n':
        newHeight = Math.max(10, selectedElement.height/2 - localY);
        offsetY = selectedElement.height/2 - newHeight/2;
        if (maintainAspect) newWidth = newHeight * aspectRatio;
        break;
      default: // corners
        let w = activeHandle.includes('e') ? localX + selectedElement.width/2 : selectedElement.width/2 - localX;
        let h = activeHandle.includes('s') ? localY + selectedElement.height/2 : selectedElement.height/2 - localY;
        if (maintainAspect){
          const scale = Math.max(w / selectedElement.width, h / selectedElement.height);
          newWidth = selectedElement.width * scale;
          newHeight = selectedElement.height * scale;
        } else { newWidth = Math.max(10, w); newHeight = Math.max(10, h); }
        offsetX = activeHandle.includes('w') ? selectedElement.width/2 - newWidth/2 : 0;
        offsetY = activeHandle.includes('n') ? selectedElement.height/2 - newHeight/2 : 0;
    }

    selectedElement.width = newWidth;
    selectedElement.height = newHeight;
    const rotatedOffsetX = offsetX * Math.cos(selectedElement.rotation) - offsetY * Math.sin(selectedElement.rotation);
    const rotatedOffsetY = offsetX * Math.sin(selectedElement.rotation) + offsetY * Math.cos(selectedElement.rotation);
    selectedElement.x += rotatedOffsetX;
    selectedElement.y += rotatedOffsetY;
    drawCanvas();
  }
});

canvas.addEventListener('mouseup', () => {
  isDragging = isResizing = isRotating = false;
  activeHandle = null;
});
// ===== Add Elements to Canvas (no duplicates) =====
// ===== Add Elements to Canvas (no duplicates) =====
const defaultSize = { width: 80, height: 80 };

elementsPanel.querySelectorAll('button').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation(); 
    const type = btn.dataset.element;
    if (!type) return;

    // Check if an element of this type already exists
    const exists = elementsOnCanvas.some(el => el.type === type);
    if (exists) {
      // Select existing element and refresh layers
      selectedElement = elementsOnCanvas.find(el => el.type === type);
      drawCanvas();
      updateLayersPanel(); // <-- this ensures layers panel updates
      return;
    }

    const newEl = {
      type,
      x: canvas.width / 2,
      y: canvas.height / 2,
      width: defaultSize.width,
      height: defaultSize.height,
      rotation: 0,
      color: '#7dd3fc',
      text: type === 'textbox' ? 'Text' : ''
    };

    elementsOnCanvas.push(newEl);
    selectedElement = newEl; // select the new element
    drawCanvas();
    updateLayersPanel();
  });
});


// ===== Layers Panel Update =====
function updateLayersPanel() {
  const layersList = document.getElementById('layersList');
  if (!layersList) return;
  layersList.innerHTML = '';

  elementsOnCanvas.forEach((el, i) => {
    const item = document.createElement('div');
    item.className = 'layer-item';
    item.textContent = el.type + (el.text ? `: ${el.text}` : '');
    item.addEventListener('click', () => {
      selectedElement = el;
      drawCanvas();
    });
    layersList.appendChild(item);
  });
}
