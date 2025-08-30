const poseInstructions = {
    squat: {
      title: "คำแนะนำท่าสควอท (Squat)",
      description: "เหยียดขาตามเส้นที่เป็นแนวตั้ง จากนั้นงอเข่าลงไปจนกระทั่งส่วนล่างของลำตัวเป็นเส้นตรงกับพื้น และกลับมายืนตัวอย่างช้าๆ",
      image: "https://cdn.websites.hibu.com/d4b37b9a07404a0ea5366a52aad2aa96/dms3rep/multi/Squat.jpg"
    },
    pushup: {
      title: "คำแนะนำท่าวิดพื้น (Pushup)",
      description: "วางมือกว้างระดับหัวไหล่ งอข้อศอกลงให้ลำตัวตรง ไม่แอ่นหลังหรือยกสะโพก",
      image: "https://www.fitnesseducation.edu.au/wp-content/uploads/2020/10/Pushups.jpg"
    },
    bicep: {
      title: "คำแนะนำท่าบริหารแขน ยกดัมเบล (Bicep Curl)",
      description: "ยืนตรงหรือนั่ง ถือดัมเบลแล้วงอข้อศอกขึ้น หลังตรง โดยไม่แกว่งแขนหรือขยับลำตัว",
      image: "https://tse3.mm.bing.net/th/id/OIP.hHgTwZUxdVPDfBNvVC45kwHaGg?r=0&w=2048&h=1801&rs=1&pid=ImgDetMain&o=7&rm=3.jpg"
    },
    plank: {
      title: "คำแนะนำท่าแพลงก์ (Plank)",
      description: "วางข้อศอกใต้หัวไหล่ เกร็งลำตัวให้ตรง ไม่ยกสะโพกสูงหรือต่ำเกินไป",
      image: "https://img.winnews.tv/files/site/aff0f470025e166b7038ae5ba9916c5e.jpg"
    }
};

// ตัวแปรสำหรับ MediaPipe และ Camera
let pose, camera;
let currentExercise = null;
let counts = { squat: 0, pushup: 0, bicep: 0, plank: 0 };
let goingDown = false;
let plankStartTime = null;
let totalPlankTime = 0;
let timerInterval = null;

// รอให้ DOM โหลดเสร็จ
document.addEventListener("DOMContentLoaded", () => {
  // ตั้งค่า elements
  const videoElement = document.getElementById("input_video");
  const canvasElement = document.getElementById("output_canvas");
  const canvasCtx = canvasElement.getContext("2d");
  const countDisplay = document.getElementById("count-display");
  const feedbackDisplay = document.getElementById("feedback-display");
  const timerDisplay = document.getElementById("timer");

  // ฟังก์ชันแสดงคำแนะนำ (รวม 2 ฟังก์ชันที่ซ้ำกัน)
  function showInstruction(exercise) {
    const data = poseInstructions[exercise];
    if (!data) return;

    // อัปเดต instruction-box elements (ถ้ามี)
    const titleEl = document.getElementById("instruction-title");
    const descEl = document.getElementById("instruction-description");
    const imgEl = document.getElementById("instruction-image");
    
    if (titleEl && descEl && imgEl) {
      titleEl.textContent = data.title;
      descEl.textContent = data.description;
      imgEl.src = data.image;
      imgEl.style.display = "block";
    }

    // อัปเดต pose elements (ถ้ามี)
    const poseTitle = document.getElementById("pose-title");
    const poseDescription = document.getElementById("pose-description");
    const poseImage = document.getElementById("pose-image");
    
    if (poseTitle && poseDescription && poseImage) {
      poseTitle.textContent = data.title;
      poseDescription.textContent = data.description;
      poseImage.src = data.image;
      poseImage.style.display = "block";
    }

    // อัปเดต exercise-description และ pose-image (ถ้ามี)
    const exerciseDesc = document.getElementById("exercise-description");
    const exerciseImg = document.getElementById("pose-image");
    
    if (exerciseDesc && exerciseImg) {
      exerciseDesc.textContent = data.description;
      exerciseImg.src = data.image;
      exerciseImg.style.display = "block";
    }
  }

  // Event listeners สำหรับปุ่มเลือกท่าออกกำลังกาย
  document.querySelectorAll(".exercise").forEach(button => {
    button.addEventListener("click", () => {
      const exercise = button.dataset.ex;
      currentExercise = exercise;
      goingDown = false;
      
      // รีเซ็ต feedback และแสดง count ปัจจุบัน
      if (feedbackDisplay) feedbackDisplay.textContent = "";
      if (countDisplay) countDisplay.textContent = `Count: ${counts[exercise]}`;
      
      // แสดงคำแนะนำ
      showInstruction(exercise);
    });
  });

  // Event listeners สำหรับปุ่ม Start, Stop, Exit
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const exitBtn = document.getElementById("exitBtn");

  if (startBtn) {
    startBtn.addEventListener("click", () => {
      // ซ่อนภาพและกล่องคำแนะนำ
      const poseImage = document.getElementById("pose-image");
      const instructionBox = document.getElementById("instruction-box");
      
      if (poseImage) poseImage.style.display = "none";
      if (instructionBox) instructionBox.style.display = "none";
      
      // เริ่มกล้อง
      if (camera) camera.start();
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener("click", () => {
      // แสดงภาพและกล่องคำแนะนำ
      const poseImage = document.getElementById("pose-image");
      const instructionBox = document.getElementById("instruction-box");
      
      if (poseImage) poseImage.style.display = "block";
      if (instructionBox) instructionBox.style.display = "block";
      
      // หยุดกล้องและ timer
      if (camera) camera.stop();
      stopPlankTimer();
    });
  }

  if (exitBtn) {
    exitBtn.addEventListener("click", () => {
      // หยุดทุกอย่างและรีเซ็ต
      if (camera) camera.stop();
      stopPlankTimer();
      
      // รีเซ็ตค่าทั้งหมด
      totalPlankTime = 0;
      counts = { squat: 0, pushup: 0, bicep: 0, plank: 0 };
      currentExercise = null;
      
      // รีเซ็ต display
      if (timerDisplay) timerDisplay.textContent = "Plank Time: 0s";
      if (feedbackDisplay) feedbackDisplay.textContent = "";
      if (countDisplay) countDisplay.textContent = "Count: 0";
    });
  }

  // ฟังก์ชันคำนวณมุม
  function getAngle(A, B, C) {
    const AB = { x: A.x - B.x, y: A.y - B.y };
    const CB = { x: C.x - B.x, y: C.y - B.y };
    const dot = AB.x * CB.x + AB.y * CB.y;
    const magAB = Math.sqrt(AB.x ** 2 + AB.y ** 2);
    const magCB = Math.sqrt(CB.x ** 2 + CB.y ** 2);
    
    if (magAB === 0 || magCB === 0) return 0;
    
    const cosAngle = dot / (magAB * magCB);
    const clampedCos = Math.max(-1, Math.min(1, cosAngle)); // จำกัดค่าไว้ระหว่าง -1 ถึง 1
    const angle = Math.acos(clampedCos);
    return (angle * 180) / Math.PI;
  }

  // ฟังก์ชันวาดเส้นและมุม
  function drawLineWithAngle(a, b, c, angle, isCorrect) {
    if (!canvasCtx || !canvasElement) return;
    
    const color = isCorrect ? "green" : "red";
    
    canvasCtx.beginPath();
    canvasCtx.moveTo(a.x * canvasElement.width, a.y * canvasElement.height);
    canvasCtx.lineTo(b.x * canvasElement.width, b.y * canvasElement.height);
    canvasCtx.lineTo(c.x * canvasElement.width, c.y * canvasElement.height);
    canvasCtx.lineWidth = 6;
    canvasCtx.strokeStyle = color;
    canvasCtx.stroke();

    canvasCtx.beginPath();
    canvasCtx.arc(b.x * canvasElement.width, b.y * canvasElement.height, 8, 0, 2 * Math.PI);
    canvasCtx.fillStyle = color;
    canvasCtx.fill();

    canvasCtx.fillStyle = color;
    canvasCtx.font = "16px Arial";
    canvasCtx.fillText(`${angle.toFixed(0)}°`, b.x * canvasElement.width + 5, b.y * canvasElement.height - 5);
  }
  

  // ฟังก์ชัน Plank Timer
  function startPlankTimer() {
    if (!plankStartTime) plankStartTime = Date.now();
    if (!timerInterval) {
      timerInterval = setInterval(() => {
        const now = Date.now();
        totalPlankTime += (now - plankStartTime) / 1000;
        plankStartTime = now;
        if (timerDisplay) {
          timerDisplay.innerText = `Plank Time: ${totalPlankTime.toFixed(1)}s`;
        }
      }, 100);
    }
  }

  function stopPlankTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    plankStartTime = null;
  }

  // ตั้งค่า MediaPipe Pose
  if (typeof Pose !== 'undefined') {
    pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
    });
    
    pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    // ฟังก์ชันประมวลผล pose
    pose.onResults(results => {
      if (!canvasCtx || !canvasElement) return;
      
      canvasCtx.save();
      canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
      canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

      if (!results.poseLandmarks || !currentExercise) {
        canvasCtx.restore();
        return;
      }

      const lm = results.poseLandmarks;
      let feedback = "";
      let correct = false;

      // Squat
      if (currentExercise === "squat") {
        const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
        const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
        
        const leftKneeAngle = getAngle(leftHip, leftKnee, leftAnkle);
        const rightKneeAngle = getAngle(rightHip, rightKnee, rightAnkle);
        const leftHipAngle = getAngle(lm[11], leftHip, leftKnee);
        const rightHipAngle = getAngle(lm[12], rightHip, rightKnee);
        
        const minKnee = Math.min(leftKneeAngle, rightKneeAngle);
        const minHip = Math.min(leftHipAngle, rightHipAngle);
        
        correct = (minKnee < 90 && minHip < 100);
        
        if (correct) {
          goingDown = true;
          feedback = "✅ ท่าถูกต้อง";
        } else if (goingDown && minKnee > 150) {
          counts.squat++;
          goingDown = false;
          feedback = "✅ นับได้ 1 ครั้ง";
        } else {
          feedback = `❌ เข่า: ${minKnee.toFixed(0)}° (ต้อง < 90°), สะโพก: ${minHip.toFixed(0)}° (ต้อง < 100°)`;
        }
        
        drawLineWithAngle(lm[11], leftHip, leftKnee, leftHipAngle, leftHipAngle < 100);
        drawLineWithAngle(leftHip, leftKnee, leftAnkle, leftKneeAngle, leftKneeAngle < 90);
        drawLineWithAngle(lm[12], rightHip, rightKnee, rightHipAngle, rightHipAngle < 100);
        drawLineWithAngle(rightHip, rightKnee, rightAnkle, rightKneeAngle, rightKneeAngle < 90);
      }

      // Push-up
      else if (currentExercise === "pushup") {
        const leftShoulder = lm[11], leftElbow = lm[13], leftWrist = lm[15];
        const rightShoulder = lm[12], rightElbow = lm[14], rightWrist = lm[16];
        
        const leftElbowAngle = getAngle(leftShoulder, leftElbow, leftWrist);
        const rightElbowAngle = getAngle(rightShoulder, rightElbow, rightWrist);
        const minElbow = Math.min(leftElbowAngle, rightElbowAngle);
        
        correct = (minElbow < 90);
        
        if (correct) {
          goingDown = true;
          feedback = "✅ ท่าถูกต้อง";
        } else if (goingDown && minElbow > 160) {
          counts.pushup++;
          goingDown = false;
          feedback = "✅ นับได้ 1 ครั้ง";
        } else {
          feedback = `❌ ข้อศอก: ${minElbow.toFixed(0)}° (ต้อง < 90°)`;
        }
        
        drawLineWithAngle(leftShoulder, leftElbow, leftWrist, leftElbowAngle, leftElbowAngle < 90);
        drawLineWithAngle(rightShoulder, rightElbow, rightWrist, rightElbowAngle, rightElbowAngle < 90);
      }

      // Bicep Curl
      else if (currentExercise === "bicep") {
        const leftShoulder = lm[11], leftElbow = lm[13], leftWrist = lm[15];
        const rightShoulder = lm[12], rightElbow = lm[14], rightWrist = lm[16];

        const leftElbowAngle = getAngle(leftShoulder, leftElbow, leftWrist);
        const rightElbowAngle = getAngle(rightShoulder, rightElbow, rightWrist);
        const minElbow = Math.min(leftElbowAngle, rightElbowAngle);

        correct = (minElbow < 50);

        if (correct) {
          goingDown = true;
          feedback = "✅ ท่าถูกต้อง";
        } else if (goingDown && minElbow > 160) {
          counts.bicep++;
          goingDown = false;
          feedback = "✅ นับได้ 1 ครั้ง";
        } else {
          feedback = `❌ ข้อศอก: ${minElbow.toFixed(0)}° (ต้อง < 50°)`;
        }

        drawLineWithAngle(leftShoulder, leftElbow, leftWrist, leftElbowAngle, leftElbowAngle < 50);
        drawLineWithAngle(rightShoulder, rightElbow, rightWrist, rightElbowAngle, rightElbowAngle < 50);
      }

      // Plank
      else if (currentExercise === "plank") {
        const leftShoulder = lm[11], leftHip = lm[23], leftAnkle = lm[27];
        const rightShoulder = lm[12], rightHip = lm[24], rightAnkle = lm[28];

        const leftAngle = getAngle(leftShoulder, leftHip, leftAnkle);
        const rightAngle = getAngle(rightShoulder, rightHip, rightAnkle);
        const minAngle = Math.min(leftAngle, rightAngle);

        correct = (minAngle > 160);

        if (correct) {
          startPlankTimer();
          feedback = "✅ ท่าถูกต้อง";
        } else {
          stopPlankTimer();
          feedback = `❌ ลำตัว: ${minAngle.toFixed(0)}° (ต้อง > 160°)`;
        }

        drawLineWithAngle(leftShoulder, leftHip, leftAnkle, leftAngle, leftAngle > 160);
        drawLineWithAngle(rightShoulder, rightHip, rightAnkle, rightAngle, rightAngle > 160);
      }

      // แสดงผลลัพธ์
      if (feedbackDisplay) feedbackDisplay.textContent = feedback;
      if (["squat", "pushup", "bicep"].includes(currentExercise) && countDisplay) {
        countDisplay.textContent = `Count: ${counts[currentExercise]}`;
      }

      canvasCtx.restore();
    });
  }

  // ตั้งค่า Camera
  if (typeof Camera !== 'undefined' && videoElement) {
    camera = new Camera(videoElement, {
      onFrame: async () => {
        if (pose) {
          await pose.send({ image: videoElement });
        }
      },
      width: 640,
      height: 480
    });
  }
});