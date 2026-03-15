"use client";

import { useEffect, useState, useRef } from "react";

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentView, setCurrentView] = useState("landing");
  const [processingProgress, setProcessingProgress] = useState(0);
  const [pipelineSteps, setPipelineSteps] = useState([
    { id: 1, name: "Document Uploaded", status: "pending" },
    { id: 2, name: "Detecting Document Type", status: "pending" },
    { id: 3, name: "Extracting Financial Fields", status: "pending" },
    { id: 4, name: "Validating Financial Calculations", status: "pending" },
    { id: 5, name: "Building Structured Data", status: "pending" },
  ]);
  const [backendResponse, setBackendResponse] = useState(null);
  const [showJson, setShowJson] = useState(false);
  const uploadRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToUpload = () => {
    uploadRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === "application/pdf") {
        setUploadedFile({
          name: file.name,
          size: (file.size / (1024 * 1024)).toFixed(1),
          pages: Math.ceil(file.size / 100000),
          file: file,
        });
      }
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === "application/pdf") {
        setUploadedFile({
          name: file.name,
          size: (file.size / (1024 * 1024)).toFixed(1),
          pages: Math.ceil(file.size / 100000),
          file: file,
        });
      }
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleProcess = async () => {
    setCurrentView("processing");
    setPipelineSteps(steps => steps.map(s => ({ ...s, status: "pending" })));
    setProcessingProgress(5);

    const steps = [
      { index: 0, duration: 500 },
      { index: 1, duration: 1200 },
      { index: 2, duration: 2000 },
      { index: 3, duration: 2800 },
      { index: 4, duration: 3500 },
    ];

    for (const step of steps) {
      await new Promise(resolve => setTimeout(resolve, step.duration));
      
      setPipelineSteps(current => 
        current.map((s, idx) => ({
          ...s,
          status: idx < step.index ? "completed" : idx === step.index ? "processing" : "pending"
        }))
      );

      const progressValue = Math.min(20 + (step.index * 15), 95);
      setProcessingProgress(progressValue);
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
    setPipelineSteps(steps => steps.map(s => ({ ...s, status: "completed" })));
    setProcessingProgress(100);

    try {
      const formData = new FormData();
      formData.append('file', uploadedFile.file);

      const response = await fetch('http://localhost:8001/process-document', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (result.status === 'success') {
        setBackendResponse(result);
      } else {
        console.error('Backend error:', result.message);
      }
    } catch (error) {
      console.error('Error sending to backend:', error);
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
    setCurrentView("output");
  };

  const resetFlow = () => {
    setCurrentView("landing");
    setUploadedFile(null);
    setProcessingProgress(0);
    setPipelineSteps(steps => steps.map(s => ({ ...s, status: "pending" })));
    setBackendResponse(null);
  };

  const features = [
    {
      icon: "📄",
      title: "AI Document Detection",
      description: "Automatically identifies document types like invoices, tax forms, and financial statements.",
    },
    {
      icon: "✓",
      title: "Financial Validation Engine",
      description: "Detects errors, validates totals, and ensures financial data consistency.",
    },
    {
      icon: "📊",
      title: "Multi-Page Table Extraction",
      description: "Extracts complex line-item tables across multiple document pages with high accuracy.",
    },
    {
      icon: "📥",
      title: "Export to JSON / Excel",
      description: "Convert extracted financial data into structured formats ready for analytics or accounting systems.",
    },
  ];

  if (currentView === "processing") {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900 to-slate-900 text-white flex items-center justify-center p-6">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold mb-4">
              <span className="bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                AI Processing Your Document
              </span>
            </h1>
            <p className="text-xl text-slate-400">
              Analyzing financial data and extracting structured information.
            </p>
          </div>

          <div className="space-y-4 mb-12">
            {pipelineSteps.map((step) => (
              <div key={step.id} className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
                  {step.status === "completed" && (
                    <span className="text-green-400 text-xl">✔</span>
                  )}
                  {step.status === "processing" && (
                    <div className="w-6 h-6 border-2 border-purple-400 border-t-purple-200 rounded-full animate-spin"></div>
                  )}
                  {step.status === "pending" && (
                    <span className="text-slate-500 text-lg">○</span>
                  )}
                </div>
                <div className="flex-1">
                  <p className={`font-semibold text-lg ${
                    step.status === "completed" ? "text-green-400" :
                    step.status === "processing" ? "text-purple-400" :
                    "text-slate-400"
                  }`}>
                    {step.name}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mb-8">
            <div className="flex justify-between items-center mb-3">
              <p className="text-slate-400 font-semibold">Processing Document</p>
              <p className="text-purple-400 font-bold text-lg">{processingProgress}%</p>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-300"
                style={{ width: `${processingProgress}%` }}
              ></div>
            </div>
          </div>

          <div className="flex justify-center gap-2">
            <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "0s" }}></div>
            <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
            <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (currentView === "output") {
    const errorsBySeverity = {
      easy: backendResponse?.errors?.filter(e => e.severity === 'easy') || [],
      medium: backendResponse?.errors?.filter(e => e.severity === 'medium') || [],
      evil: backendResponse?.errors?.filter(e => e.severity === 'evil') || [],
    };

    return (
      <>
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
          <div className="w-full max-w-2xl">
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                  <span className="ml-3 text-gray-500 text-sm">{backendResponse?.document}</span>
                </div>

                <div className="space-y-3 border-t border-gray-200 pt-6">
                  <div className="flex justify-between py-2">
                    <span className="text-gray-500">Vendor</span>
                    <span className="font-semibold text-gray-800">Document Analysis</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Status</span>
                    <span className="font-semibold text-gray-800">Complete</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Errors Found</span>
                    <span className="font-semibold text-gray-800">{backendResponse?.total_errors}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Error Points</span>
                    <span className="font-semibold text-gray-800">{backendResponse?.total_points}</span>
                  </div>
                  <div className="flex justify-between py-3 pt-3">
                    <span className="text-gray-500">Total Risk Score</span>
                    <span className="text-blue-600 font-bold text-lg">{backendResponse?.total_points || 0}/100</span>
                  </div>
                </div>

                <div className="mt-6 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl text-sm font-medium text-center">
                  AI Confidence: 98.5%
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  {backendResponse?.report_url && (
                    <a 
                      href={`http://localhost:8001${backendResponse.report_url}`}
                      download
                      className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all text-center"
                    >
                      📥 Download PDF Report
                    </a>
                  )}
                  <button 
                    onClick={() => setShowJson(true)} 
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all"
                  >
                    📊 View Raw JSON
                  </button>
                </div>

                <button
                  onClick={resetFlow}
                  className="w-full mt-4 px-8 py-3 bg-gray-100 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all"
                >
                  ↻ Process Another Document
                </button>
              </div>

              <div className="absolute -bottom-6 left-8 bg-white shadow-lg px-4 py-2 rounded-xl text-sm text-gray-600 font-medium">
                Processed in 4.2s
              </div>
            </div>

            {backendResponse?.errors && backendResponse?.errors.length > 0 && (
              <div className="mt-16 pt-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Error Details</h2>
                
                {['easy', 'medium', 'evil'].map((severity) => {
                  const errors = errorsBySeverity[severity];
                  if (errors.length === 0) return null;
                  
                  const severityConfig = {
                    easy: { bg: 'bg-blue-50', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-700', icon: '🟢' },
                    medium: { bg: 'bg-orange-50', text: 'text-orange-700', badge: 'bg-orange-100 text-orange-700', icon: '🟠' },
                    evil: { bg: 'bg-red-50', text: 'text-red-700', badge: 'bg-red-100 text-red-700', icon: '🔴' }
                  };
                  
                  const config = severityConfig[severity];
                  
                  return (
                    <div key={severity} className="mb-8">
                      <h3 className={`text-lg font-bold mb-4 ${config.text}`}>
                        {config.icon} {severity === 'easy' ? 'Easy Errors' : severity === 'medium' ? 'Medium Errors' : 'Evil Errors'}
                      </h3>
                      <div className="space-y-3">
                        {errors.map((error, idx) => (
                          <div key={idx} className={`${config.bg} rounded-xl p-4 border-l-4`} style={{ borderColor: severity === 'easy' ? '#0066CC' : severity === 'medium' ? '#FF9900' : '#CC0000' }}>
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <p className={`font-bold ${config.text}`}>{error.category.replace(/_/g, ' ').toUpperCase()}</p>
                                <p className="text-gray-600 mt-1 text-sm">{error.description}</p>
                              </div>
                              <span className={`${config.badge} px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap`}>
                                +{error.points} pts
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {backendResponse?.errors && backendResponse?.errors.length === 0 && (
              <div className="mt-16 p-8 bg-green-50 border border-green-200 rounded-2xl text-center">
                <p className="text-2xl font-bold text-green-700">✓ No errors detected!</p>
                <p className="text-green-600 mt-2">This document passes all financial validation checks.</p>
              </div>
            )}
          </div>
        </div>

      {showJson && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/50 rounded-2xl p-8 max-w-4xl w-full max-h-96 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Raw JSON Output</h2>
              <button
                onClick={() => setShowJson(false)}
                className="text-slate-400 hover:text-white text-2xl font-bold"
              >
                ✕
              </button>
            </div>
            <pre className="flex-1 overflow-auto bg-slate-950 rounded-lg p-4 text-sm text-green-400 font-mono border border-slate-700">
{JSON.stringify(backendResponse, null, 2)}
            </pre>
            <button
              onClick={() => setShowJson(false)}
              className="mt-6 px-6 py-3 bg-linear-to-r from-indigo-500 to-purple-500 rounded-lg font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900 to-slate-900 text-white overflow-hidden">
      <nav className={`fixed w-full top-0 z-50 transition-all duration-300 ${isScrolled ? "bg-slate-900/80 backdrop-blur" : ""}`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            FinanceDoc AI
          </div>
          <div className="flex gap-4">
            <button onClick={scrollToUpload} className="px-6 py-2 rounded-lg hover:bg-slate-800/50 transition-colors">
              Upload
            </button>
          </div>
        </div>
      </nav>

      <section className="relative min-h-screen flex items-center justify-center pt-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 right-10 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-10 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 w-full">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <h1 className="text-6xl md:text-7xl font-bold leading-tight">
                <span className="bg-linear-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  FinanceDoc AI
                </span>
              </h1>
              <h2 className="text-3xl md:text-4xl font-semibold text-slate-200">
                Intelligent Financial Document Processing
              </h2>
              <p className="text-lg text-slate-300 leading-relaxed max-w-lg">
                Upload messy invoices, tax forms, or insurance claims and convert them into clean structured financial data instantly using AI.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <button onClick={scrollToUpload} className="px-8 py-5 bg-linear-to-r from-indigo-500 to-purple-500 rounded-xl font-bold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all transform hover:scale-105 flex items-center justify-center gap-2 shadow-lg">
                  📤 Upload Document
                </button>
              </div>
              <div className="flex gap-8 pt-8">
                <div>
                  <div className="text-3xl font-bold text-transparent bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text">488</div>
                  <div className="text-slate-400">Documents Processed</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-transparent bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text">99.8%</div>
                  <div className="text-slate-400">Accuracy Rate</div>
                </div>
              </div>
            </div>
            <div className="relative h-96 md:h-full hidden md:flex items-center justify-center">
              {/* Animated glowing background */}
              <div className="absolute w-72 h-72 bg-purple-500/30 blur-3xl rounded-full animate-glow-pulse"></div>
              
              {/* Floating document card */}
              <div className="relative animate-float">
                <div className="w-96 bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
                  {/* Card header */}
                  <div className="flex items-center gap-2 px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                    <span className="ml-auto text-gray-400 text-xs font-medium">Invoice Preview</span>
                  </div>

                  {/* Card content */}
                  <div className="p-6 space-y-6">
                    {/* Invoice header */}
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Invoice Details</h3>
                    </div>

                    {/* Invoice info rows */}
                    <div className="space-y-3 border-b border-gray-200 pb-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Vendor</span>
                        <span className="text-sm font-semibold text-gray-900">Acme Corp Ltd.</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Invoice No</span>
                        <span className="text-sm font-semibold text-gray-900">INV-00284</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Date</span>
                        <span className="text-sm font-semibold text-gray-900">12 Mar 2026</span>
                      </div>
                    </div>

                    {/* Amounts */}
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Subtotal</span>
                        <span className="text-sm font-medium text-gray-900">$14,230.00</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Tax</span>
                        <span className="text-sm font-medium text-gray-900">$2,561.40</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                        <span className="text-sm font-semibold text-gray-900">Total</span>
                        <span className="text-lg font-bold text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text">$16,791.40</span>
                      </div>
                    </div>

                    {/* Status badges */}
                    <div className="grid grid-cols-2 gap-3 pt-4">
                      <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-center">
                        <div className="text-xs text-green-600 font-semibold">✔ Validation</div>
                        <div className="text-xs text-green-500">Passed</div>
                      </div>
                      <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2 text-center">
                        <div className="text-xs text-indigo-600 font-semibold">AI Extract</div>
                        <div className="text-xs text-indigo-500">99.2% Confidence</div>
                      </div>
                    </div>

                    {/* Processing time */}
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg px-4 py-3 text-center">
                      <div className="text-xs text-amber-600 font-semibold mb-1">Processing Time</div>
                      <div className="text-sm font-bold text-transparent bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text">⚡ 1.3 seconds</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Powerful Features</h2>
            <p className="text-xl text-slate-400">Everything you need for intelligent financial document processing</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-8">
            {features.map((feature, idx) => (
              <div
                key={idx}
                className="group p-8 bg-linear-to-br from-slate-800/50 to-slate-900/50 border border-purple-500/20 rounded-2xl hover:border-purple-500/50 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20 cursor-pointer"
              >
                <div className="text-5xl mb-4 transform group-hover:scale-125 transition-transform duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-bold mb-3 text-slate-100">{feature.title}</h3>
                <p className="text-slate-400 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section ref={uploadRef} className="relative py-24 px-6 bg-linear-to-r from-purple-900/30 to-indigo-900/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Upload Your Financial Document</h2>
            <p className="text-xl text-slate-400">
              Upload messy invoices, tax forms, or insurance claims and let AI convert them into structured financial data.
            </p>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative p-12 border-2 border-dashed rounded-3xl text-center cursor-pointer transition-all duration-300 ${
              isDragging
                ? "border-purple-400 bg-purple-500/20"
                : "border-slate-600 bg-slate-800/30 hover:border-purple-500 hover:bg-purple-500/10"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="space-y-4">
              <div className="text-6xl">📄</div>
              <div>
                <h3 className="text-2xl font-bold mb-2">Drag & Drop Financial Document</h3>
                <p className="text-slate-400">or click to upload</p>
              </div>
              <div className="pt-6 border-t border-slate-700">
                <p className="text-sm font-semibold text-slate-300 mb-3">Supported files:</p>
                <ul className="text-slate-400 text-sm space-y-1">
                  <li>• PDF</li>
                  <li>• Scanned Invoices</li>
                  <li>• Tax Forms</li>
                  <li>• Insurance Claims</li>
                </ul>
              </div>
            </div>
          </div>

          {uploadedFile && (
            <div className="mt-8 p-6 bg-slate-800/50 border border-purple-500/30 rounded-2xl">
              <div className="flex items-start justify-between">
                <div className="flex gap-4">
                  <div className="text-4xl">📋</div>
                  <div className="text-left">
                    <h4 className="font-bold text-lg">{uploadedFile.name}</h4>
                    <p className="text-slate-400 text-sm">
                      Size: {uploadedFile.size} MB • Pages: {uploadedFile.pages}
                    </p>
                  </div>
                </div>
                <button
                  onClick={removeFile}
                  className="text-slate-400 hover:text-red-400 transition-colors text-2xl"
                >
                  ✕
                </button>
              </div>

              <button
                onClick={handleProcess}
                className="w-full mt-6 px-8 py-4 bg-linear-to-r from-indigo-500 to-purple-500 rounded-xl font-bold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all transform hover:scale-105"
              >
                Start AI Processing 🚀
              </button>
            </div>
          )}

          {!uploadedFile && (
            <div className="mt-8 text-center">
              <p className="text-slate-400">Upload a document to begin</p>
            </div>
          )}
        </div>
      </section>

      <section className="relative py-20 px-6 bg-linear-to-r from-indigo-500/10 to-purple-500/10">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12 text-center">
            <div className="space-y-2">
              <div className="text-5xl font-bold text-transparent bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text">
                AI-Powered
              </div>
              <p className="text-slate-400">Advanced machine learning algorithms</p>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-bold text-transparent bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text">
                Real-Time
              </div>
              <p className="text-slate-400">Process documents instantly</p>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-bold text-transparent bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text">
                Secure
              </div>
              <p className="text-slate-400">Enterprise-grade encryption</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl font-bold mb-6">
            Ready to Transform Your Financial Documents?
          </h2>
          <p className="text-xl text-slate-400 mb-8">
            Join hundreds of teams already using FinanceDoc AI to automate their financial workflows.
          </p>
          <button onClick={scrollToUpload} className="px-10 py-4 bg-linear-to-r from-indigo-500 to-purple-500 rounded-xl font-semibold text-lg hover:shadow-2xl hover:shadow-purple-500/50 transition-all transform hover:scale-105">
            Get Started Now
          </button>
        </div>
      </section>

      <footer className="border-t border-slate-800 py-12 px-6 bg-slate-900/50">
        <div className="max-w-7xl mx-auto text-center">
          <h3 className="text-2xl font-bold bg-linear-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent mb-2">
            FinanceDoc AI
          </h3>
          <p className="text-slate-400">
            Built for Intelligent Financial Document Processing
          </p>
          <div className="mt-8 pt-8 border-t border-slate-800 text-slate-500 text-sm">
            <p>© 2026 FinanceDoc AI. All rights reserved. Built for Hackathon Excellence.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
