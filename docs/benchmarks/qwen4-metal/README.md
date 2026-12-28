# Qwen4 auf dem M2 Max mit qwen4-metal

Bei 122.880 Eingabetokens lag qwen4-metal mit 55,9 tok/s zwischen llama.cpp und Permalloy. Die drei Werte von qwen4-metal lagen zwischen 53,3 und 56,7 tok/s. Bei llama.cpp reichte die Spanne von 47,1 bis 69,9 tok/s. Aus dem kleinen Abstand der Mediane lässt sich kein sicherer Vorsprung ableiten.

## Decode und Promptverarbeitung im 128K-Fenster

Die ersten drei Zahlenspalten zeigen den Median der Ausgabetokens pro Sekunde aus jeweils drei Läufen. Die letzten beiden zeigen die Zeit in Sekunden für das erste Einlesen ohne Prompt-Cache, jeweils eine Messung pro Engine und Prompt. Modellstart und Ausgabe sind aus diesen Zeiten ausgeklammert.

| Engine | Kurz | 65.536 | 122.880 | Prefill 65.536 (s) | Prefill 122.880 (s) |
|---|---:|---:|---:|---:|---:|
| Splash | 179,0 | 98,5 | 90,4 | 52,8 | 101,1 |
| MLX-Serve | 112,8 | 65,1 | 64,0 | 88,9 | 171,0 |
| llama.cpp | 94,9 | 85,6 | 57,3 | 93,1 | 184,8 |
| **qwen4-metal** | **90,3** | **50,7** | **55,9** | **134,5** | **237,6** |
| Permalloy | 64,2 | 55,0 | 54,0 | 65,6 | 138,1 |

Beim Zusatztest mit 65.536 statt 131.072 Tokens Kontextfenster erreichte qwen4-metal mit dem kurzen Prompt 76,6 tok/s. Für die anderen Engines liegen in dieser Reihe nur 128K-Werte vom 27.12. vor. Die [36 Referenzwerte](../qwen4-context.csv) blieben unverändert. Die [zwölf Prefill-Zeiten](reference-warmups.csv) stammen aus den damaligen Pi-Protokollen. Auch die vier Kurztests sind darin enthalten, allerdings ohne Token- und Cache-Zähler. Alle 36 zugehörigen Messläufe stimmen mit der Referenz-CSV überein.

## Einzelwerte von qwen4-metal

| Fenster | Eingabe | Decode in tok/s, Läufe 1 bis 3 | Prefill mit Cache (ms) | Gesamte Anfrage (s) |
|---|---:|---|---:|---:|
| 64K | 97 | 59,2 · 85,0 · 76,6 | 32,9 | 6,76 |
| 128K | 97 | 80,6 · 105,4 · 90,3 | 33,7 | 5,77 |
| 128K | 65.536 | 61,7 · 50,7 · 43,1 | 78,9 | 11,66 |
| 128K | 122.880 | 55,9 · 53,3 · 56,7 | 70,9 | 10,36 |

Die letzten beiden Spalten sind Mediane. Bei jeder Wiederholung kamen alle bis auf fünf Tokens aus dem Cache. Bei den langen Prompts kostete das Auslagern der Checkpoints auf die SSD nach der Ausgabe weitere 1,0 bis 1,35 Sekunden pro Anfrage. Diese Zeit steckt in der Gesamtdauer. Die Decode-Zeit des Servers wich in den zwölf Messläufen um höchstens 8,7 ms von der Stream-Dauer in Pi ab.

## Versuchsaufbau

Am 28.12.2026 lief [qwen4-metal 488037d](https://github.com/magarcia/qwen4-metal/commit/488037d834f94474f9ab15c76e8bd22950b80dde) mit Metal 4 auf einem MacBook Pro M2 Max, 96 GB, macOS 26.7.5, am Netzteil. Apple Clang 21.0.0, C++17, `-O3 -mcpu=native -fobjc-arc`. Die vier Vergleichsreihen stammen unverändert aus [Commit 1157bc1](https://github.com/rupertgermann/pi-agent-tests/commit/1157bc17c6618f44069556cd5280612312a31816).

Pi 1.10.0 schickte die [gleichen Nachrichten](../qwen4-context.mjs) per Streaming an einen neuen lokalen Server pro Serie. Keine Tools, kein Verlauf, keine Kompaktierung. Thinking high, Temperatur 1, top_p 0,95, top_k 20, min_p 0. Die adaptive Temperatur der Engine blieb aktiv. Nach dem internen Serverstart folgten ein Warmup mit 96 Ausgabetokens und drei Läufe mit je 512 Tokens inklusive Thinking.

### Modell und lokaler Build

Die drei ggml-org-Dateien von Qwen4-35B-A3B Q4_K_M wurden mit `llama-gguf-split --merge` aus b13171 zusammengeführt. Alle 882 Tensoren stimmten in Form, Datentyp und Inhalt bytegenau mit den Originalen überein. Der [lokale Patch](q4km.patch) gilt nur für diese Gewichte. Er behandelt alle 40 Schichten als Hauptmodell und liest die PLE-Faltung als BF16. Ohne die zweite Korrektur folgte auf „The capital of France is“ ein „B“. Mit ihr war ` Paris` das wahrscheinlichste Token, ID 11751, Logit 16,7454. Das ist ein Funktionstest. Ein vollständiger Abgleich der Logits mit einer anderen Engine steht aus.

```sh
./qwen4-metal serve -m "$MERGED" --engram "$MERGED" --dflash "$DRAFT" \
  --context 131072 --host 127.0.0.1 --port "$PORT" --kv-cache f16 \
  --no-eco --mtp 3 --think-budget-reserve 0 --no-think-loop-guard
```

Der Zusatztest nutzte `--context 65536`. Die Think-Optionen verhindern, dass die Engine vor dem Ausgabelimit einen Antwortteil erzwingt. `--mtp 3` aktiviert hier Spekulation mit dem vorhandenen [Inco-DFlash2-Drafter](https://huggingface.co/incoai/Qwen4-35B-A3B-DFlash2/tree/c5a9152602aa9af9165e518f1df3aa09688217fe) von Splash, BF16, fünf Schichten, Blockgröße 8. Das Modell hat keinen eingebauten MTP-Kopf. Die Engine kann auch frühere Tokenfolgen vorschlagen. Die Zähler umfassen beide Quellen.

Splash 1.9.1-m1 nutzte DFlash2, MLX-Serve v26.12.6 lud MTP und llama.cpp b13171 nutzte bis zu drei MTP-Vorschläge. Permalloy 1f27138 lief mit dem Profil `fast` und dem ergänzten MTP-Kopf. Die Messung vergleicht diese Konfigurationen. Sie isoliert weder den Einfluss des Drafters noch den des KV-Caches.

### Messkontrollen

Der Patch protokolliert die Engine-Zeiten mit sechs Nachkommastellen in Millisekunden und exportiert die Token-IDs vor der Inferenz. Für jede Anfrage prüfte der Runner sämtliche IDs gegen `llama-tokenize` b13171 mit dem High-Template vom 27.12. Die CSV enthält SHA-256 über die IDs als Little-Endian-Int32 und die ersten 16 Hexziffern des Nachrichten-Hashes.

Die [Messdaten](samples.csv) enthalten die Warmups als Lauf 0. Die [Serverprotokolle](server.log.txt) zeigen Metal-Gerät, Cache-Nutzung und Draft-Zähler. Die Pfade zum temporären Verzeichnis sind gekürzt, die Zeilenumbrüche normalisiert. Die Engine berechnet tok/s als Ausgabetokens geteilt durch Decode-Sekunden. Das erste Token wurde bereits am Ende der Promptverarbeitung ausgewählt. Die Raten von Splash und llama.cpp basieren auf 511 statt 512 Tokens, ein Unterschied von rund 0,2 %. Die Referenzwerte folgen jeweils der Serverangabe. `stream_ms` misst den Abstand zwischen dem ersten und letzten Text- oder Thinking-Fragment in Pi.
