import React, { useState } from "react";
import {
  FileText,
  Download,
  ClipboardCheck,
  Send,
  Settings,
  BookOpen,
  Layers,
  Loader2,
  CheckCircle2,
  PenTool,
} from "lucide-react";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  HeadingLevel,
} from "docx";
import { saveAs } from "file-saver";

const App = () => {
  const [formData, setFormData] = useState({
    jenjang: "SD",
    fase: "A",
    mapel: "",
    materi: "",
    jumlah: 50, // Default langsung 50
    kesulitan: "Sedang",
  });

  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentBatch, setCurrentBatch] = useState(0);

  // Fungsi untuk menentukan jumlah opsi berdasarkan jenjang
  const getOpsiAturan = (jenjang) => {
    if (jenjang === "SD") return "WAJIB 3 opsi (A, B, C)";
    if (jenjang === "SMP") return "WAJIB 4 opsi (A, B, C, D)";
    return "WAJIB 5 opsi (A, B, C, D, E)";
  };

  const handleGenerate = async () => {
    if (!formData.mapel || !formData.materi) {
      alert("Harap isi Mata Pelajaran dan Materi!");
      return;
    }

    setIsLoading(true);
    setResult(""); // Reset awal
    let allResults = ""; // Variabel penampung sementara

    const totalSoal = parseInt(formData.jumlah);
    const batchSize = 10;
    const totalLoops = Math.ceil(totalSoal / batchSize);

    try {
      for (let i = 0; i < totalLoops; i++) {
        setCurrentBatch(i + 1);
        const startNo = i * batchSize + 1;
        const endNo = Math.min((i + 1) * batchSize, totalSoal);

        const userPrompt =
          `Buatkan soal pilihan ganda nomor ${startNo} sampai ${endNo}. Mapel: ${
            formData.mapel
          }, Materi: ${formData.materi}, Jenjang: ${
            formData.jenjang
          }. Wajib ada narasi/stimulus, gunakan ${getOpsiAturan(
            formData.jenjang
          )}, dan sertakan kunci jawaban di bawah soal. Langsung soal tanpa pembuka dan penutup.`.trim();

        const response = await fetch(
          `/api/generate?prompt=${encodeURIComponent(userPrompt)}`
        );
        const finalData = await response.json();

        if (finalData && finalData.result && finalData.result.response) {
          allResults += finalData.result.response + "\n\n---\n\n";
          setResult(allResults); // Update state dengan akumulasi semua soal
        } else {
          // Jika satu batch gagal, hentikan loop agar tidak error beruntun
          throw new Error("Batch terhenti");
        }
      }
    } catch (error) {
      console.error(error);
      alert("Koneksi terganggu atau limit API tercapai.");
    } finally {
      setIsLoading(false);
      setCurrentBatch(0);
    }
  };

  const downloadWord = () => {
    if (!result) return;

    const lines = result.split("\n");
    const soalElements = [];
    const kunciJawaban = [];
    let nomorSoal = 1;

    // 1. Proses Teks: Memisahkan Soal dan Kunci
    lines.forEach((line) => {
      const trimmedLine = line.trim();

      // Abaikan garis pemisah --- dan baris kosong
      if (trimmedLine === "---" || trimmedLine === "") return;

      // Cek apakah ini baris kunci jawaban
      if (
        trimmedLine.toLowerCase().includes("kunci jawaban:") ||
        trimmedLine.toLowerCase().includes("kunci:")
      ) {
        kunciJawaban.push(
          `${nomorSoal}. ${trimmedLine.split(":").pop().trim()}`
        );
        nomorSoal++;
      } else {
        // Ini adalah baris soal atau opsi
        const isHeader =
          trimmedLine.startsWith("###") || /^\d+\./.test(trimmedLine);

        soalElements.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            children: [
              new TextRun({
                text: trimmedLine.replace("### ", ""),
                bold: isHeader, // Tebalkan jika itu nomor soal
                size: 24, // Ukuran font 12pt
              }),
            ],
            spacing: { before: 120 },
          })
        );
      }
    });

    // 2. Susun Dokumen
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            // Judul Utama
            new Paragraph({
              text: `DAFTAR SOAL: ${formData.mapel.toUpperCase()}`,
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              spacing: { after: 300 },
            }),

            // Informasi Jenjang
            new Paragraph({
              children: [
                new TextRun({
                  text: `Jenjang: ${formData.jenjang} | Fase: ${formData.fase}`,
                  bold: true,
                }),
                new TextRun({ text: `\nMateri: ${formData.materi}`, break: 1 }),
              ],
              spacing: { after: 400 },
            }),

            // Masukkan Semua Soal
            ...soalElements,

            // Baris Baru & Halaman Kunci Jawaban
            new Paragraph({ text: "", break: 2 }),
            new Paragraph({
              text: "KUNCI JAWABAN",
              heading: HeadingLevel.HEADING_2,
              alignment: AlignmentType.CENTER,
              spacing: { before: 400, after: 200 },
            }),

            // Masukkan Kunci Jawaban dalam Format Grid/Baris
            ...kunciJawaban.map(
              (kunci) =>
                new Paragraph({
                  children: [new TextRun({ text: kunci, bold: true })],
                  spacing: { before: 40 },
                })
            ),
          ],
        },
      ],
    });

    // 3. Eksekusi Download
    Packer.toBlob(doc).then((blob) => {
      saveAs(blob, `Soal_Rapi_${formData.mapel}.docx`);
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* PANEL KIRI: FORM */}
        <div className="bg-white rounded-2xl shadow-xl p-6 h-fit border border-slate-200">
          <div className="flex items-center gap-3 mb-8">
            {/* Ikon dengan warna gradasi yang melambangkan kekuatan/power */}
            <div className="bg-gradient-to-br from-orange-500 to-red-600 p-3 rounded-2xl shadow-lg shadow-orange-200">
              <PenTool className="text-white w-6 h-6" />{" "}
              {/* Ganti ikon jadi PenTool (Lucide) */}
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-orange-600 via-red-600 to-amber-500 bg-clip-text text-transparent">
                PenaPintar
              </h1>
              <p className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">
                Power AI Assistant
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Jenjang
                </label>
                <select
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.jenjang}
                  onChange={(e) =>
                    setFormData({ ...formData, jenjang: e.target.value })
                  }
                >
                  <option value="SD">SD (3 Opsi)</option>
                  <option value="SMP">SMP (4 Opsi)</option>
                  <option value="SMA">SMA (5 Opsi)</option>
                  <option value="SMK">SMK (5 Opsi)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Fase
                </label>
                <select
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.fase}
                  onChange={(e) =>
                    setFormData({ ...formData, fase: e.target.value })
                  }
                >
                  {formData.jenjang === "SD" &&
                    ["A", "B", "C"].map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  {formData.jenjang === "SMP" && <option value="D">D</option>}
                  {(formData.jenjang === "SMA" || formData.jenjang === "SMK") &&
                    ["E", "F"].map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">
                Mata Pelajaran
              </label>
              <input
                type="text"
                placeholder="Misal: Informatika, IPAS..."
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.mapel}
                onChange={(e) =>
                  setFormData({ ...formData, mapel: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Jumlah Soal (Max 50)
                </label>
                <input
                  type="number"
                  max="50"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.jumlah}
                  onChange={(e) =>
                    setFormData({ ...formData, jumlah: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Kesulitan
                </label>
                <select
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.kesulitan}
                  onChange={(e) =>
                    setFormData({ ...formData, kesulitan: e.target.value })
                  }
                >
                  <option value="Mudah">Mudah</option>
                  <option value="Sedang">Sedang</option>
                  <option value="HOTS">HOTS</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">
                Topik Materi
              </label>
              <textarea
                rows="3"
                placeholder="Contoh: Dampak Sosial Informatika..."
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.materi}
                onChange={(e) =>
                  setFormData({ ...formData, materi: e.target.value })
                }
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={isLoading}
              className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 transition-all active:scale-95 ${
                isLoading ? "bg-slate-400" : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Mengerjakan Batch {currentBatch}...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Generate Soal
                </>
              )}
            </button>
          </div>
        </div>

        {/* PANEL KANAN: PREVIEW */}
        <div className="bg-white rounded-2xl shadow-xl p-6 border border-slate-200 flex flex-col h-[650px]">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-700">Preview Soal</h2>
            <div className="flex gap-2">
              {" "}
              {/* Bungkus dengan div agar tombol berjajar */}
              {result && !isLoading && (
                <button
                  onClick={downloadWord}
                  className="bg-blue-50 text-blue-600 border border-blue-100 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                >
                  <Download className="w-4 h-4" /> Word
                </button>
              )}
              {result && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(result);
                    alert("Teks disalin!");
                  }}
                  className="bg-slate-50 text-slate-600 border border-slate-100 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-200 transition-all shadow-sm"
                >
                  <ClipboardCheck className="w-4 h-4" /> Salin
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 bg-slate-900 text-green-400 border border-slate-700 rounded-xl p-5 overflow-y-auto font-mono text-sm shadow-inner">
            {isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-400 mb-4"></div>
                <p>
                  Sedang Menyusun Batch ke-{currentBatch}...
                  <br />
                  Mohon tunggu, jangan tutup halaman.
                </p>
              </div>
            ) : result ? (
              <pre className="whitespace-pre-wrap">{result}</pre>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center italic">
                <p>Silahkan isi data dan klik Generate.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
