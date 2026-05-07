// ========== КАНВАС ==========
const canvas = document.getElementById('graphCanvas');
let ctx = canvas.getContext('2d');

// ========== ГРАФ ==========
let graph = { vertices: [], edges: [] };
let selectedVertexId = null;
let draggedVertex = null;
let dragOffset = { x: 0, y: 0 };
let isPanning = false;
let panStart = { x: 0, y: 0 };
let viewOffset = { x: 0, y: 0 };
let highlightedEdges = new Set();
let pendingEdgeStart = null;

// ========== ИСТОРИЯ (UNDO/REDO) ==========
let history = [];
let historyIndex = -1;
const MAX_HISTORY = 50;

function saveToHistory() {
    const snapshot = JSON.parse(JSON.stringify(graph));
    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
}

function undo() {
    if (historyIndex > 0) {
        historyIndex--;
        graph = JSON.parse(JSON.stringify(history[historyIndex]));
        selectedVertexId = null;
        pendingEdgeStart = null;
        highlightedEdges.clear();
        draw();
        statusMessage('Отменено');
    }
}

function redo() {
    if (historyIndex < history.length - 1) {
        historyIndex++;
        graph = JSON.parse(JSON.stringify(history[historyIndex]));
        selectedVertexId = null;
        pendingEdgeStart = null;
        highlightedEdges.clear();
        draw();
        statusMessage('Повторено');
    }
}

// ========== РАЗМЕР ХОЛСТА ==========
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    draw();
}
window.addEventListener('resize', resizeCanvas);

// ========== ОТРИСОВКА ==========
function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(viewOffset.x, viewOffset.y);

    // Рёбра
    graph.edges.forEach(edge => {
        const from = graph.vertices.find(v => v.id === edge.from);
        const to = graph.vertices.find(v => v.id === edge.to);
        if (!from || !to) return;
        const isHighlighted = highlightedEdges.has(edge.id);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.strokeStyle = isHighlighted ? '#ff0000' : '#999999';
        ctx.lineWidth = isHighlighted ? 4 : 2;
        ctx.stroke();
        if (edge.weight) {
            const midX = (from.x + to.x) / 2;
            const midY = (from.y + to.y) / 2;
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.fillText(edge.weight, midX, midY - 5);
        }
    });

    // Вершины
    graph.vertices.forEach(vertex => {
        ctx.beginPath();
        ctx.arc(vertex.x, vertex.y, 25, 0, 2 * Math.PI);
        ctx.fillStyle = selectedVertexId === vertex.id ? '#ffaa00' : '#007bff';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(vertex.label, vertex.x, vertex.y);
    });

    ctx.restore();
}

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========
function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
        x: (e.clientX - rect.left) * scaleX - viewOffset.x,
        y: (e.clientY - rect.top) * scaleY - viewOffset.y
    };
}

function findVertexAt(x, y) {
    return graph.vertices.find(v => {
        const dx = v.x - x;
        const dy = v.y - y;
        return Math.sqrt(dx * dx + dy * dy) < 25;
    });
}

function statusMessage(msg) {
    const statusDiv = document.getElementById('status');
    statusDiv.textContent = msg;
    setTimeout(() => {
        if (statusDiv.textContent === msg) statusDiv.textContent = 'Готов';
    }, 2000);
}

// ========== КОМАНДЫ ==========
function addVertex(x, y) {
    const newId = `v${graph.vertices.length + 1}`;
    graph.vertices.push({ id: newId, label: newId, x: x, y: y });
    saveToHistory();
    draw();
    statusMessage(`Добавлена вершина ${newId}`);
}

function addEdge(fromId, toId, weight = 1) {
    if (fromId === toId) {
        statusMessage('Нельзя соединить вершину саму с собой');
        return false;
    }
    const exists = graph.edges.some(e =>
        (e.from === fromId && e.to === toId) ||
        (e.from === toId && e.to === fromId)
    );
    if (exists) {
        statusMessage('Ребро уже существует');
        return false;
    }
    graph.edges.push({ id: `e${graph.edges.length + 1}`, from: fromId, to: toId, weight: weight });
    saveToHistory();
    draw();
    statusMessage(`Добавлено ребро ${fromId} → ${toId}`);
    return true;
}

function clearGraph() {
    graph = { vertices: [], edges: [] };
    selectedVertexId = null;
    pendingEdgeStart = null;
    highlightedEdges.clear();
    saveToHistory();
    draw();
    statusMessage('Граф очищен');
}

function deleteSelected() {
    if (selectedVertexId) {
        graph.vertices = graph.vertices.filter(v => v.id !== selectedVertexId);
        graph.edges = graph.edges.filter(e => e.from !== selectedVertexId && e.to !== selectedVertexId);
        selectedVertexId = null;
        saveToHistory();
        draw();
        statusMessage('Вершина удалена');
    }
}

// ========== БЭКЕНД ==========
const API_URL = 'http://localhost:8080/api/graph';

async function sendToBackend(endpoint, data) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    } catch (error) {
        statusMessage(`Ошибка: ${error.message}`);
        throw error;
    }
}

function exportGraph() {
    return {
        vertices: graph.vertices.map(v => ({ id: v.id, label: v.label })),
        edges: graph.edges.map(e => ({ from: e.from, to: e.to, weight: e.weight }))
    };
}

async function findShortestPath(fromId, toId) {
    const result = await sendToBackend('/shortest-path', {
        graph: exportGraph(),
        from: fromId,
        to: toId
    });
    if (result.path && result.path.length > 0) {
        highlightedEdges.clear();
        for (let i = 0; i < result.path.length - 1; i++) {
            const from = result.path[i];
            const to = result.path[i + 1];
            const edge = graph.edges.find(e =>
                (e.from === from && e.to === to) ||
                (e.from === to && e.to === from)
            );
            if (edge) highlightedEdges.add(edge.id);
        }
        draw();
        const panel = document.getElementById('infoPanel');
        panel.innerHTML = `<strong>✅ Путь:</strong> ${result.path.join(' → ')}<br><strong>📏 Расстояние:</strong> ${result.distance}`;
        panel.classList.add('show');
        setTimeout(() => panel.classList.remove('show'), 5000);
        statusMessage(`Путь: ${result.path.join(' → ')}`);
    } else {
        statusMessage('Путь не найден');
    }
}

async function analyzeGraph() {
    const result = await sendToBackend('/analyze', { graph: exportGraph() });
    const panel = document.getElementById('infoPanel');
    panel.innerHTML = `
        <strong>📊 Анализ</strong><br>
        • Вершин: ${result.vertexCount}<br>
        • Рёбер: ${result.edgeCount}<br>
        • Связный: ${result.isConnected ? 'Да ✅' : 'Нет ❌'}<br>
        • Диаметр: ${result.diameter !== null ? result.diameter : 'N/A'}<br>
        • Циклы: ${result.hasCycle ? 'Да' : 'Нет'}<br>
        • Компонент: ${result.components || 1}
    `;
    panel.classList.add('show');
    setTimeout(() => panel.classList.remove('show'), 8000);
    statusMessage('Анализ завершён');
}

function saveToLocal() {
    localStorage.setItem('saved_graph', JSON.stringify(exportGraph()));
    statusMessage('Сохранено');
}

function loadFromLocal() {
    const data = localStorage.getItem('saved_graph');
    if (data) {
        const loaded = JSON.parse(data);
        graph = {
            vertices: loaded.vertices.map(v => ({ ...v, x: Math.random() * 400 + 100, y: Math.random() * 400 + 100 })),
            edges: loaded.edges
        };
        selectedVertexId = null;
        pendingEdgeStart = null;
        highlightedEdges.clear();
        saveToHistory();
        draw();
        statusMessage('Загружено');
    } else {
        statusMessage('Нет сохранённого графа');
    }
}

// ========== СОБЫТИЯ МЫШИ ==========
function handleMouseDown(e) {
    const coords = getCanvasCoords(e);
    const x = coords.x, y = coords.y;
    const clicked = findVertexAt(x, y);

    if (e.ctrlKey) {
        if (clicked) {
            if (pendingEdgeStart === null) {
                pendingEdgeStart = clicked.id;
                selectedVertexId = clicked.id;
                statusMessage(`Выбрана ${clicked.label}. Выберите вторую`);
                draw();
            } else {
                addEdge(pendingEdgeStart, clicked.id);
                pendingEdgeStart = null;
                selectedVertexId = null;
                draw();
            }
        } else {
            pendingEdgeStart = null;
            selectedVertexId = null;
            draw();
        }
        return;
    }

    if (clicked) {
        draggedVertex = clicked;
        dragOffset = { x: clicked.x - x, y: clicked.y - y };
        selectedVertexId = clicked.id;
        draw();
        return;
    }

    if (e.button === 1) {
        isPanning = true;
        panStart = { x: e.clientX, y: e.clientY };
        return;
    }

    selectedVertexId = null;
    pendingEdgeStart = null;
    draw();
}

function handleMouseMove(e) {
    if (draggedVertex) {
        const coords = getCanvasCoords(e);
        draggedVertex.x = coords.x + dragOffset.x;
        draggedVertex.y = coords.y + dragOffset.y;
        draw();
    } else if (isPanning) {
        viewOffset.x += e.clientX - panStart.x;
        viewOffset.y += e.clientY - panStart.y;
        panStart = { x: e.clientX, y: e.clientY };
        draw();
    }
}

function handleMouseUp(e) {
    if (draggedVertex) {
        draggedVertex = null;
        saveToHistory();
    }
    isPanning = false;
}

function handleWheel(e) {
    e.preventDefault();
    viewOffset.x -= e.deltaX;
    viewOffset.y -= e.deltaY;
    draw();
}

function handleKeyDown(e) {
    if (e.key === 'Delete') deleteSelected();
    if (e.ctrlKey && e.key === 'z') { e.preventDefault(); undo(); }
    if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
    if (e.key === 'Escape') {
        pendingEdgeStart = null;
        selectedVertexId = null;
        draw();
        statusMessage('Отменено');
    }
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========
function init() {
    resizeCanvas();

    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel);
    window.addEventListener('keydown', handleKeyDown);

    document.getElementById('btnAddVertex').onclick = () => {
        const x = canvas.width / 2 - viewOffset.x;
        const y = canvas.height / 2 - viewOffset.y;
        addVertex(x, y);
    };
    document.getElementById('btnAddEdge').onclick = () => {
        pendingEdgeStart = null;
        statusMessage('Режим добавления ребра: Ctrl + клик по вершинам');
    };
    document.getElementById('btnFindPath').onclick = async () => {
        const from = prompt('ID начальной вершины (v1, v2...)');
        const to = prompt('ID конечной вершины');
        if (from && to) await findShortestPath(from, to);
    };
    document.getElementById('btnAnalyze').onclick = analyzeGraph;
    document.getElementById('btnClear').onclick = clearGraph;
    document.getElementById('btnSave').onclick = saveToLocal;
    document.getElementById('btnLoad').onclick = loadFromLocal;
    document.getElementById('btnUndo').onclick = undo;
    document.getElementById('btnRedo').onclick = redo;

    addVertex(200, 200);
    addVertex(450, 200);
    addVertex(450, 400);
    addVertex(200, 400);
    addEdge('v1', 'v2', 10);
    addEdge('v2', 'v3', 15);
    addEdge('v3', 'v4', 12);
    addEdge('v4', 'v1', 8);
    addEdge('v1', 'v3', 20);

    statusMessage('Готов');
}

init();