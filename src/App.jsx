import React, { useEffect, useRef, useState } from 'react';
import { loadMonaco } from './monaco-loader';
import IntelligenceSuite from './IntelligenceSuite';

function useDebounced(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}
export default function App() {
  const [monacoLoaded, setMonacoLoaded] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const editorRef = useRef(null), editorElRef = useRef(null), workerRef = useRef(null), requestCounter = useRef(0);
  const [output, setOutput] = useState('');
  const [code, setCode] = useState('# Python example\nprint("hello from pyodide")');
  const debouncedCode = useDebounced(code, 350);
  const iframeRef = useRef(null);
  useEffect(() => {
    const w = new Worker(new URL('./pyodide-worker.js', import.meta.url), { type: 'module' });
    workerRef.current = w;
    w.onmessage = e => {
      const msg=e.data;
      if(msg.type==='result') setOutput(msg.result);
      else if(msg.type==='error') setOutput('Error: '+msg.error);
    };
    w.postMessage({id:++requestCounter.current,type:'init'});
    return () => w.terminate();
  }, []);
  useEffect(() => {
    if(workerRef.current) workerRef.current.postMessage({id:++requestCounter.current,type:'run',code:debouncedCode});
  }, [debouncedCode]);
  useEffect(() => {\n    if (editorRef.current && editorRef.current.getValue() !== code) editorRef.current.setValue(code);\n  }, [code]);\n  async function ensureMonaco() {
    if(monacoLoaded) return;
    const monaco=await loadMonaco();
    setMonacoLoaded(true);
    editorRef.current=monaco.editor.create(editorElRef.current,{value:code,language:'python',minimap:{enabled:false},automaticLayout:true,theme:'vs-dark'});
    editorRef.current.onDidChangeModelContent(()=>setCode(editorRef.current.getValue()));
  }
  useEffect(() => {
    const doc=iframeRef.current?.contentWindow?.document;
    if(!doc) return;
    doc.open(); doc.write('<pre>'+escapeHtml(output)+'</pre>'); doc.close();
  },[output,showEditor]);
  return showEditor ? <div className="sf-editor-shell">
    <header className="sf-editor-head"><div><b>SCROLLFORGE IDE</b><small>CODE WORKSPACE</small></div><button onClick={()=>setShowEditor(false)}>← Intelligence Suite</button></header>
    <div className="sf-editor-layout">
      <section className="sf-editor-pane"><div className="sf-editor-toolbar"><button onClick={ensureMonaco}>Open Monaco Editor</button><span>Python · Pyodide runtime</span></div><div ref={editorElRef} className="sf-monaco-host">{!monacoLoaded&&<div className="sf-editor-placeholder">Click “Open Monaco Editor” to load the code editor.</div>}</div></section>
      <section className="sf-output-pane"><h3>Execution Output</h3><iframe title="Python execution output" ref={iframeRef}/></section>
    </div>
  </div> : <IntelligenceSuite code={code} setCode={setCode} onOpenEditor={()=>setShowEditor(true)}/>;
}
function escapeHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
