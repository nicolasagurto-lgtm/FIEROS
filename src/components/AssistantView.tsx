import React, { useState, useRef } from 'react';
import { Sparkles, Send, KeyRound, Bot, User, Paperclip, X } from 'lucide-react';
import type { Appointment, InventoryItem, PartCategory } from '../types';

interface AssistantViewProps {
  appointments: Appointment[];
  inventory: InventoryItem[];
  onAddAppointment: (apt: Omit<Appointment, 'id'>) => void;
  onAdjustStock: (id: string, delta: number) => void;
  onAddItem?: (item: Omit<InventoryItem, 'id'>) => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const GEMINI_KEY_STORAGE = 'fieros_gemini_api_key';

export const AssistantView: React.FC<AssistantViewProps> = ({
  inventory,
  onAdjustStock,
  onAddItem,
}) => {
  const [apiKey, setApiKey] = useState<string>(
    () => localStorage.getItem(GEMINI_KEY_STORAGE) || ''
  );
  const [showKeyInput, setShowKeyInput] = useState<boolean>(() => !localStorage.getItem(GEMINI_KEY_STORAGE));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    mimeType: string;
    base64?: string;
    textContent?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: '¡Hola! Soy el asistente IA de Control de Inventario de FIEROS. Puedo revisar stock bajo, valorizar tu bodega, ajustar unidades o analizar y ordenar archivos (CSV, TXT, fotos o PDFs) para cargarlos al inventario.',
    },
  ]);

  const saveApiKey = (val: string) => {
    setApiKey(val.trim());
    localStorage.setItem(GEMINI_KEY_STORAGE, val.trim());
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isText =
      file.type.startsWith('text/') ||
      file.name.endsWith('.csv') ||
      file.name.endsWith('.txt');

    const reader = new FileReader();
    reader.onload = () => {
      if (isText && typeof reader.result === 'string') {
        setAttachedFile({
          name: file.name,
          mimeType: file.type || 'text/plain',
          textContent: reader.result,
        });
      } else if (typeof reader.result === 'string') {
        const base64 = reader.result.split(',')[1] || '';
        setAttachedFile({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64,
        });
      }
    };
    if (isText) {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const buildContextSummary = () => {
    const invSummary = inventory
      .map(
        (i) =>
          `- ${i.name} (SKU: ${i.sku}, Cat: ${i.category}, Stock: ${i.stock}, Mín: ${i.minStock}, Precio: $${i.unitPrice})`
      )
      .join('\n');

    return `Eres el asistente IA interno de Control de Inventario de "Automotriz FIEROS" (taller mecánico). Hablas SIEMPRE con el personal del taller. Responde en español, de forma clara, práctica y concisa.

Inventario actual:
${invSummary}

Categorías válidas: Filtros, Frenos, Aceites y Lubricantes, Encendido, Suspensión, Eléctrico, Otros.

Si el usuario te pide DESCONTAR o AGREGAR STOCK de un repuesto existente, incluye al final un bloque JSON exacto así:
\`\`\`json
{"action":"ADJUST_STOCK","sku":"SKU_EXACTO","delta":-1}
\`\`\`
Si el usuario sube datos (CSV, TXT, tabla o foto) y te pide ORDENARLOS y CARGARLOS al inventario, clasifica cada ítem en una categoría válida e incluye al final un bloque JSON exacto así:
\`\`\`json
{"action":"ADD_ITEMS","items":[{"sku":"SKU-01","name":"Nombre","category":"Filtros","stock":5,"minStock":2,"unitPrice":10000,"location":"","supplier":""}]}
\`\`\``;
  };

  const applyAiActions = (rawText: string): string => {
    const jsonMatch = rawText.match(/```json\s*([\s\S]*?)```/);
    if (!jsonMatch) return rawText;

    let cleanText = rawText.replace(/```json[\s\S]*?```/, '').trim();
    try {
      const cmd = JSON.parse(jsonMatch[1]);
      if (cmd.action === 'ADD_ITEMS' && Array.isArray(cmd.items) && onAddItem) {
        let added = 0;
        for (const it of cmd.items) {
          if (it?.name && it?.sku) {
            onAddItem({
              sku: String(it.sku).toUpperCase(),
              name: String(it.name),
              category: (it.category as PartCategory) || 'Otros',
              stock: Number(it.stock) || 0,
              minStock: Number(it.minStock) || 2,
              unitPrice: Number(it.unitPrice) || 0,
              location: String(it.location || ''),
              supplier: String(it.supplier || ''),
            });
            added++;
          }
        }
        if (added > 0) {
          cleanText += `\n\n✅ ${added} repuesto(s) ordenados y agregados al Inventario.`;
        }
      } else if (cmd.action === 'ADJUST_STOCK' && cmd.sku && typeof cmd.delta === 'number') {
        const found = inventory.find(
          (i) => i.sku.toLowerCase() === String(cmd.sku).toLowerCase()
        );
        if (found) {
          onAdjustStock(found.id, cmd.delta);
          cleanText += `\n\n✅ Stock actualizado: ${found.name} (${cmd.delta > 0 ? '+' : ''}${cmd.delta} uds).`;
        }
      }
    } catch {
      // Ignore malformed JSON
    }
    return cleanText;
  };

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? input).trim();
    if ((!text && !attachedFile) || loading) return;

    const currentFile = attachedFile;
    const displayMsg = currentFile
      ? `${text || 'Analiza este archivo'} [📎 ${currentFile.name}]`
      : text;

    const userMsg: ChatMessage = { role: 'user', text: displayMsg };
    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInput('');
    setAttachedFile(null);

    if (!apiKey) {
      const lowOrOut = inventory.filter((i) => i.stock <= i.minStock);
      const fallback = `Para respuestas completas con Gemini, pega tu API Key arriba. Mientras tanto, según tus datos actuales:\n• Tienes ${inventory.length} repuestos registrados.\n• Repuestos con stock bajo o agotados (${lowOrOut.length}): ${
        lowOrOut.map((i) => `${i.name} (${i.stock} uds)`).join(', ') || 'Ninguno'
      }.`;
      setMessages((prev) => [...prev, { role: 'assistant', text: fallback }]);
      return;
    }

    setLoading(true);
    const models = [
      'gemini-3.8-flash',
      'gemini-3.5-flash',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ];
    let lastError = 'No se pudo obtener respuesta.';

    try {
      for (const model of models) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
              apiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                contents: [
                  {
                    role: 'user',
                    parts: [
                      {
                        text: `${buildContextSummary()}\n\nHistorial reciente:\n${messages
                          .slice(-6)
                          .map((m) => `${m.role === 'user' ? 'Usuario' : 'Asistente'}: ${m.text}`)
                          .join('\n')}\n\nConsulta actual del usuario: ${
                          text || 'Analiza el archivo adjunto.'
                        }${
                          currentFile?.textContent
                            ? `\n\nContenido del archivo (${currentFile.name}):\n${currentFile.textContent.slice(0, 12000)}`
                            : ''
                        }`,
                      },
                      ...(currentFile?.base64
                        ? [
                            {
                              inline_data: {
                                mime_type: currentFile.mimeType,
                                data: currentFile.base64,
                              },
                            },
                          ]
                        : []),
                    ],
                  },
                ],
                generationConfig: {
                  temperature: 0.4,
                  maxOutputTokens: 5000,
                },
              }),
            }
          );

          clearTimeout(timeoutId);

          if (res.status === 503 || res.status === 404) {
            lastError = `Modelo ${model} no disponible (${res.status})`;
            continue;
          }

          if (!res.ok) {
            const err = await res.text();
            throw new Error(`Error ${res.status}: ${err}`);
          }

          const data = await res.json();
          const rawReply =
            data?.candidates?.[0]?.content?.parts?.[0]?.text ||
            'No recibí respuesta de Gemini.';
          const reply = applyAiActions(rawReply);
          setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
          return;
        } catch (err) {
          clearTimeout(timeoutId);
          lastError = err instanceof Error ? err.message : 'Error desconocido';
        }
      }

      // Local smart fallback so the assistant always responds even if Gemini is busy
      const q = text.toLowerCase();
      const lowOrOut = inventory.filter((i) => i.stock <= i.minStock);
      const totalVal = inventory.reduce((acc, i) => acc + i.stock * i.unitPrice, 0);
      const formatCLP = (n: number) =>
        new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(n);

      let localReply = '';
      if (currentFile?.textContent && onAddItem) {
        const lines = currentFile.textContent
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const dataLines = lines.slice(1); // skip header
        let added = 0;
        const guessCategory = (name: string): PartCategory => {
          const n = name.toLowerCase();
          if (n.includes('filtro')) return 'Filtros';
          if (n.includes('freno') || n.includes('pastilla') || n.includes('balata') || n.includes('disco')) return 'Frenos';
          if (n.includes('aceite') || n.includes('lubri') || n.includes('refrigerante')) return 'Aceites y Lubricantes';
          if (n.includes('bujía') || n.includes('bujia') || n.includes('bobina') || n.includes('encendido')) return 'Encendido';
          if (n.includes('amortiguador') || n.includes('bandeja') || n.includes('terminal') || n.includes('suspensi')) return 'Suspensión';
          if (n.includes('batería') || n.includes('bateria') || n.includes('alternador') || n.includes('led') || n.includes('ampolleta')) return 'Eléctrico';
          return 'Otros';
        };
        for (const row of dataLines) {
          const cols = row.split(',').map((c) => c.trim());
          if (cols.length >= 2 && cols[0] && cols[1]) {
            onAddItem({
              sku: cols[0].toUpperCase(),
              name: cols[1],
              category: guessCategory(cols[1]),
              stock: Number(cols[2]) || 0,
              minStock: Number(cols[3]) || 2,
              costPrice: Number(cols[4]) || 0,
              unitPrice: Number(cols[5]) || 0,
              location: cols[6] || '',
              supplier: cols[7] || '',
            });
            added++;
          }
        }
        localReply =
          added > 0
            ? `✅ Procesé "${currentFile.name}" localmente (Gemini estaba saturado): ${added} repuesto(s) clasificados por categoría y agregados al Inventario.`
            : `No pude extraer filas válidas de "${currentFile.name}".`;
      } else if (q.includes('hola') || q.includes('buenas')) {
        localReply = `¡Hola! (Modo respaldo local porque Gemini está saturado: ${lastError}). Tienes ${inventory.length} repuestos registrados y ${lowOrOut.length} alertas de stock. ¿Qué necesitas revisar?`;
      } else if (q.includes('faltan') || q.includes('bajo') || q.includes('stock')) {
        localReply = `Repuestos con stock bajo o agotados (${lowOrOut.length}):\n${
          lowOrOut.map((i) => `• ${i.name} (${i.sku}): ${i.stock} uds (mín ${i.minStock})`).join('\n') ||
          'Todo el inventario está sobre el stock mínimo.'
        }`;
      } else if (q.includes('resumen') || q.includes('bodega') || q.includes('valor')) {
        const totalUnits = inventory.reduce((acc, i) => acc + i.stock, 0);
        localReply = `Resumen de Bodega:\n• Repuestos: ${inventory.length}\n• Unidades totales: ${totalUnits}\n• Valorizado venta: ${formatCLP(totalVal)}\n• Alertas de stock: ${lowOrOut.length}`;
      } else {
        localReply = `Gemini no respondió (${lastError}). Mientras se normaliza, aquí tienes el estado actual: ${inventory.length} repuestos, ${lowOrOut.length} alertas de stock, valorizado ${formatCLP(totalVal)}.`;
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: localReply }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2>Asistente IA — FIEROS</h2>
          <p className="subtitle">
            Consulta sobre inventario, repuestos faltantes, citas del día y planificación.
          </p>
        </div>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => setShowKeyInput((v) => !v)}
        >
          <KeyRound size={14} />
          {apiKey ? 'API Key Configurada ✓' : 'Configurar API Key'}
        </button>
      </div>

      {showKeyInput && (
        <div className="card" style={{ padding: '1rem' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>
            Gemini API Key (Google AI Studio)
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="password"
                className="input"
                style={{ flex: 1 }}
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                placeholder="AIzaSy..."
              />
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowKeyInput(false)}
              >
                Guardar
              </button>
            </div>
          </label>
        </div>
      )}

      <div className="quick-prompts">
        <button
          className="btn btn-outline btn-sm"
          onClick={() => handleSend('¿Qué repuestos faltan o están bajo stock mínimo?')}
        >
          <Sparkles size={14} /> Repuestos faltantes
        </button>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => handleSend('Dame un resumen del valorizado y stock por categoría.')}
        >
          <Sparkles size={14} /> Resumen bodega
        </button>
        <button
          className="btn btn-outline btn-sm"
          onClick={() =>
            handleSend('Ordena los datos del archivo adjunto por categoría y cárgalos al inventario.')
          }
        >
          <Sparkles size={14} /> Ordenar y cargar archivo
        </button>
      </div>

      <div className="card chat-box">
        <div className="chat-messages">
          {messages.map((m, idx) => (
            <div key={idx} className={`chat-msg chat-${m.role}`}>
              <div className="chat-avatar">
                {m.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div className="chat-bubble">{m.text}</div>
            </div>
          ))}
          {loading && (
            <div className="chat-msg chat-assistant">
              <div className="chat-avatar">
                <Bot size={16} />
              </div>
              <div className="chat-bubble">Pensando...</div>
            </div>
          )}
        </div>

        {attachedFile && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.4rem 0.75rem',
              background: 'var(--bg)',
              borderTop: '1px solid var(--border)',
              fontSize: '0.78rem',
            }}
          >
            <span>📎 {attachedFile.name}</span>
            <button
              type="button"
              className="btn-close"
              style={{ fontSize: '1rem' }}
              onClick={() => setAttachedFile(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        <form
          className="chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.csv,.txt"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
          <button
            type="button"
            className="btn-icon"
            onClick={() => fileInputRef.current?.click()}
            title="Adjuntar imagen, PDF o CSV"
          >
            <Paperclip size={16} />
          </button>
          <input
            type="text"
            className="input"
            style={{ flex: 1 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregúntale al asistente o adjunta un archivo..."
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Send size={16} />
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
};
