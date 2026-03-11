import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import './App.css'

function App() {
  const [candles, setCandles] = useState([])
  const [step, setStep] = useState('planting') 
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);

  const maxCandles = 5
  const candleMessages = [
    "ເລີ່ມປັກເຫຼັ້ມທີ 1 ເລີຍ...",
    "ເຫຼັ້ມທີ 2 ຕາມມາແລ້ວ!",
    "ເຫຼັ້ມທີ 3 ຂໍໃຫ້ມີຄວາມສຸກ",
    "ເຫຼັ້ມທີ 4 ໃກ້ຈະຄົບແລ້ວ",
    "ເຫຼັ້ມສຸດທ້າຍແລ້ວເດີ້!"
  ]

  const fixedPositions = [
    { x: 50, y: 38 }, { x: 42, y: 36 }, { x: 58, y: 36 }, { x: 45, y: 33 }, { x: 55, y: 33 }
  ]

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      audioContextRef.current = audioContext;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkBlow = () => {
        if (analyserRef.current === null) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
        let average = sum / bufferLength;

        if (average > 40) { 
          handleBlowOut();
        } else {
          animationFrameRef.current = requestAnimationFrame(checkBlow);
        }
      };
      checkBlow();
    } catch (err) {
      console.error("Microphone access denied", err);
    }
  };

  const handleBlowOut = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    analyserRef.current = null;

    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
    setStep('blown');
    setTimeout(() => setStep('mail-small'), 1500);
  };

  const handleGlobalClick = () => {
    if (step === 'planting') {
      if (candles.length < maxCandles) {
        const pos = fixedPositions[candles.length]
        setCandles([...candles, { id: Date.now(), x: pos.x, y: pos.y, img: `/candle-${Math.floor(Math.random() * 3) + 1}.png` }])
        if (candles.length + 1 === maxCandles) {
          setStep('praying');
          startListening(); 
        }
      }
    } 
    else if (step === 'praying') {
      handleBlowOut();
    } 
    else if (step === 'mail-small') {
      setStep('mail-big');
    } 
    else if (step === 'mail-big') {
      setStep('mail-open');
    }
    else if (step === 'mail-open') {
      setStep('mail-small'); // ກົດອີກບາດເພື່ອຫຍໍ້ກັບ
    }
  };

  return (
    <div className="main-wrapper" onClick={handleGlobalClick}>
      <div className="cake-area">
        
        <AnimatePresence>
          {step.includes('mail') && (
            <motion.div 
              className={`envelope-container ${step}`}
              initial={{ y: 200, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 200, opacity: 0 }}
              transition={{ type: 'spring', damping: 15 }}
            >
              <div className="envelope-wrapper">
                {step === 'mail-open' ? (
                  <img src="/envelope-open.png" className="envelope-img-asset open-img" alt="envelope open" />
                ) : (
                  <img src="/envelope-close.png" className="envelope-img-asset" alt="envelope close" />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="cake-box">
          <img src="/cake.png" alt="Cake" className="cake-img" />
          {candles.map((c) => (
            <div key={c.id} className="candle-item" style={{ left: `${c.x}%`, top: `${c.y}%` }}>
              <div className="candle-wrapper">
                {['planting', 'praying'].includes(step) && (
                  <motion.img src="/fire-02.png" className="fire-img" animate={{ opacity: [0.8, 1, 0.9], scale: [1, 1.1, 1] }} transition={{ repeat: Infinity }} />
                )}
                <img src={c.img} className="candle-img-asset" />
              </div>
            </div>
          ))}
        </div>

        <div className="instruction-text-simple">
          {step === 'planting' && (candleMessages[candles.length] || "ຄົບແລ້ວ!")}
          {step === 'praying' && "ອາທິຖານແລ້ວເປົ່າໃສ່ໄມ ຫຼື ກົດໜ້າຈໍ! 🌬️"}
          {step === 'mail-small' && "ມີຈົດໝາຍມາສົ່ງ! ກົດເບິ່ງເລີຍ 📩"}
          {step === 'mail-big' && "ກົດອີກບາດເພື່ອເປີດອ່ານ 📩"}
        </div>
      </div>
    </div>
  )
}
export default App