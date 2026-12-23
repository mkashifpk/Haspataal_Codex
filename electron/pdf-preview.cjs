const { randomUUID } = require('node:crypto');
const { BrowserWindow, session } = require('electron');

const documents = new Map();
let previewSession;

function isolatedPreviewSession() {
  if (!previewSession) {
    // In-memory storage gives Chromium's PDF viewer a usable origin without
    // sharing the terminal's session, assets, or document buffers.
    previewSession = session.fromPartition('haspataal-pdf-preview');
    previewSession.setPermissionCheckHandler(() => false);
    previewSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    previewSession.protocol.handle('app', request => {
      const bytes = request.method === 'GET' ? documents.get(request.url) : undefined;
      if (!bytes) return new Response(null, { status: 404 });
      return new Response(bytes, {
        headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' },
      });
    });
  }
  return previewSession;
}

async function openPdfPreview(parent, bytes, viewers) {
  const viewer = new BrowserWindow({
    width: 1050,
    height: 850,
    parent,
    webPreferences: {
      session: isolatedPreviewSession(),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      plugins: true,
    },
  });
  const url = `app://document-preview/${randomUUID()}.pdf`;
  documents.set(url, bytes);
  viewers.add(viewer);
  viewer.once('closed', () => {
    documents.delete(url);
    viewers.delete(viewer);
  });
  viewer.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  viewer.webContents.on('will-navigate', event => event.preventDefault());
  try {
    await viewer.loadURL(url);
    return !viewer.isDestroyed();
  } catch (error) {
    if (viewer.isDestroyed()) return false;
    viewer.destroy();
    throw error;
  }
}

module.exports = { openPdfPreview };
