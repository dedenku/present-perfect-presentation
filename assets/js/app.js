document.addEventListener('DOMContentLoaded', () => {
    // --- Basic Setup ---
    AOS.init({ duration: 700, once: true });
    const swiper = new Swiper('.swiper-container', {
        direction: 'horizontal', loop: false,
        pagination: { el: '.swiper-pagination', clickable: true },
        navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
        on: { init: () => AOS.refresh(), slideChange: () => AOS.refresh() }
    });
    lucide.createIcons();

    // Theme Toggle
    const themeToggle = document.getElementById('theme-toggle');
    const darkIcon = document.getElementById('theme-toggle-dark-icon');
    const lightIcon = document.getElementById('theme-toggle-light-icon');

    if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        if(lightIcon) lightIcon.classList.remove('hidden');
    } else {
        document.documentElement.classList.remove('dark');
        if(darkIcon) darkIcon.classList.remove('hidden');
    }

    if(themeToggle) {
        themeToggle.addEventListener('click', () => {
            if(darkIcon) darkIcon.classList.toggle('hidden');
            if(lightIcon) lightIcon.classList.toggle('hidden');
            if (localStorage.getItem('color-theme')) {
                if (localStorage.getItem('color-theme') === 'light') {
                    document.documentElement.classList.add('dark');
                    localStorage.setItem('color-theme', 'dark');
                } else {
                    document.documentElement.classList.remove('dark');
                    localStorage.setItem('color-theme', 'light');
                }
            } else {
                if (document.documentElement.classList.contains('dark')) {
                    document.documentElement.classList.remove('dark');
                    localStorage.setItem('color-theme', 'light');
                } else {
                    document.documentElement.classList.add('dark');
                    localStorage.setItem('color-theme', 'dark');
                }
            }
        });
    }

    // Sidebar
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const quickRefBtn = document.getElementById('quick-ref-btn');
    if(sidebar) {
        const sidebarContent = `
            <button id="sidebar-close" class="absolute top-3 right-3 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                <svg class="w-6 h-6" data-lucide="x"></svg>
            </button>
            <h2 class="text-xl font-bold mb-4">Quick Reference</h2>
            <div class="space-y-4">
                <div>
                    <h3 class="font-bold text-lg text-perfect-simple">Present Perfect Simple</h3>
                    <div class="mt-2 space-y-2 text-sm">
                        <p class="border-l-2 border-positive-border pl-2"><b>[+]</b> S + have/has + V3</p>
                        <p class="border-l-2 border-negative-border pl-2"><b>[-]</b> S + haven't/hasn't + V3</p>
                        <p class="border-l-2 border-question-border pl-2"><b>[?]</b> Have/Has + S + V3?</p>
                    </div>
                </div>
                <div>
                    <h3 class="font-bold text-lg text-perfect-continuous">Present Perfect Continuous</h3>
                    <div class="mt-2 space-y-2 text-sm">
                        <p class="border-l-2 border-positive-border pl-2"><b>[+]</b> S + have/has + been + V-ing</p>
                        <p class="border-l-2 border-negative-border pl-2"><b>[-]</b> S + haven't/hasn't + been + V-ing</p>
                        <p class="border-l-2 border-question-border pl-2"><b>[?]</b> Have/Has + S + been + V-ing?</p>
                    </div>
                </div>
            </div>
        `;
        sidebar.querySelector('.p-4').innerHTML = sidebarContent;
        lucide.createIcons(); // Re-initialize icons for sidebar

        const toggleSidebar = () => sidebar.classList.toggle('translate-x-full');
        if(sidebarToggle) sidebarToggle.addEventListener('click', toggleSidebar);
        if(quickRefBtn) quickRefBtn.addEventListener('click', toggleSidebar);
        const sidebarCloseBtn = document.getElementById('sidebar-close');
        if(sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', toggleSidebar);
    }
    
    // PDF Download
    const downloadPdfBtn = document.getElementById('download-pdf');
    if(downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', () => {
            const element = document.querySelector('[data-title="Rangkuman"]').querySelector('.container');
            const opt = {
                margin:       0.5,
                filename:     'rangkuman-present-perfect.pdf',
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true },
                jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
            };
            html2pdf().set(opt).from(element).save();
        });
    }


    // --- QUIZ LOGIC ---
    class Quiz {
        constructor(exerciseId, questionsData, config) {
            this.exerciseId = exerciseId;
            this.questions = questionsData;
            this.config = config;
            this.progress = { currentQuestion: 0, score: 0 };

            this.ui = {
                quizContainer: document.getElementById(config.quizContainer),
                question: document.getElementById(config.question),
                answers: document.getElementById(config.answers),
                feedback: document.getElementById(config.feedback),
                nextBtn: document.getElementById(config.nextBtn),
                progressBar: document.getElementById(config.progressBar),
                qCounter: document.getElementById(config.qCounter),
                totalQ: document.getElementById(config.totalQ),
                score: document.getElementById(config.score),
                resultsContainer: document.getElementById(config.resultsContainer),
                finalScore: document.getElementById(config.finalScore),
                resultMessage: document.getElementById(config.resultMessage),
                restartBtn: document.getElementById(config.restartBtn),
            };
            
            if(!this.ui.quizContainer) return; // Don't initialize if the element doesn't exist

            this.ui.nextBtn.addEventListener('click', () => this.nextQuestion());
            this.ui.restartBtn.addEventListener('click', () => this.restart());
            this.start();
        }

        start() {
            const savedProgress = JSON.parse(localStorage.getItem(this.exerciseId));
            this.progress = savedProgress || { currentQuestion: 0, score: 0 };
            
            this.ui.totalQ.textContent = this.questions.length;
            if (this.progress.currentQuestion >= this.questions.length) {
                this.showResults();
            } else {
                this.showQuestion();
            }
        }

        showQuestion() {
            this.ui.quizContainer.classList.remove('hidden');
            this.ui.resultsContainer.classList.add('hidden');
            this.ui.feedback.innerHTML = '';
            this.ui.nextBtn.classList.add('hidden');

            let currentQData = this.questions[this.progress.currentQuestion];
            let questionText = currentQData.question;
            if (currentQData.type && currentQData.type.includes('→')) {
                 questionText = `<span class="text-xs font-bold bg-blue-200 text-blue-800 rounded-full px-2 py-1">${currentQData.type}</span> ${questionText}`;
            }
            this.ui.question.innerHTML = questionText;

            this.ui.answers.innerHTML = '';
            currentQData.answers.forEach((answer, index) => {
                const button = document.createElement('button');
                button.innerHTML = answer;
                button.className = 'w-full p-3 bg-gray-200 dark:bg-gray-700 rounded-lg text-left hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors';
                button.onclick = () => this.selectAnswer(index, button);
                this.ui.answers.appendChild(button);
            });

            this.updateProgress();
        }

        selectAnswer(selectedIndex, button) {
            const currentQData = this.questions[this.progress.currentQuestion];
            const isCorrect = selectedIndex === currentQData.correct;
            
            Array.from(this.ui.answers.children).forEach(btn => btn.disabled = true);

            if (isCorrect) {
                button.className = 'w-full p-3 bg-green-500 text-white rounded-lg text-left';
                this.ui.feedback.innerHTML = `<p class="text-green-600 font-semibold">Benar! 🎉 ${currentQData.explanation}</p>`;
                this.progress.score++;
            } else {
                button.className = 'w-full p-3 bg-red-500 text-white rounded-lg text-left';
                this.ui.answers.children[currentQData.correct].className = 'w-full p-3 bg-green-500 text-white rounded-lg text-left';
                this.ui.feedback.innerHTML = `<p class="text-red-500 font-semibold">Salah. Jawaban yang benar adalah "${currentQData.answers[currentQData.correct]}".</p><p class="text-sm mt-1">${currentQData.explanation}</p>`;
            }
            
            this.ui.nextBtn.classList.remove('hidden');
        }

        nextQuestion() {
            this.progress.currentQuestion++;
            this.saveProgress();
            if (this.progress.currentQuestion >= this.questions.length) {
                this.showResults();
            } else {
                this.showQuestion();
            }
        }

        showResults() {
            this.ui.quizContainer.classList.add('hidden');
            this.ui.resultsContainer.classList.remove('hidden');
            
            this.ui.finalScore.textContent = `${this.progress.score} / ${this.questions.length}`;
            const percentage = (this.progress.score / this.questions.length) * 100;

            if (percentage === 100) {
                this.ui.resultMessage.textContent = "Sempurna! Kamu menguasai materi ini!";
                if(window.confetti) confetti({ particleCount: 150, spread: 90, origin: { y: 0.6 } });
            } else if (percentage >= 70) {
                this.ui.resultMessage.textContent = "Bagus sekali! Terus tingkatkan pemahamanmu.";
            } else {
                this.ui.resultMessage.textContent = "Jangan menyerah! Coba lagi untuk hasil yang lebih baik.";
            }
        }

        restart() {
            localStorage.removeItem(this.exerciseId);
            this.progress = { currentQuestion: 0, score: 0 };
            this.start();
        }
        
        saveProgress() {
            localStorage.setItem(this.exerciseId, JSON.stringify(this.progress));
        }
    }

    // --- QUIZ DATA & INSTANTIATION ---

    const simpleExerciseQuestions = [
        { type: '+', question: 'I ___ (finish) my assignment.', answers: ['have finished', 'has finished', 'finished', 'have finish'], correct: 0, explanation: 'Gunakan "have" untuk subjek "I", diikuti oleh V3 (finished).' },
        { type: '+', question: 'She ___ (buy) a new phone.', answers: ['has buy', 'have bought', 'has bought', 'buyed'], correct: 2, explanation: 'Gunakan "has" untuk subjek "She", diikuti oleh V3 (bought).' },
        { type: '-', question: 'We ___ (not book) the tickets yet.', answers: ['haven\'t booked', 'hasn\'t booked', 'not booked', 'don\'t book'], correct: 0, explanation: 'Gunakan "haven\'t" untuk subjek "We", diikuti oleh V3 (booked).' },
        { type: '?', question: '___ you ever ___ (be) to Japan?', answers: ['Have / been', 'Has / been', 'Did / be', 'Are / been'], correct: 0, explanation: 'Gunakan "Have" untuk subjek "you", diikuti oleh V3 (been).' },
        { type: '+ → -', question: 'Ubah: "He has written a novel."', answers: ['He hasn\'t written a novel.', 'He don\'t write a novel.', 'He no write a novel.', 'He not written a novel.'], correct: 0, explanation: 'Bentuk negatif dibuat dengan menambahkan "not" setelah "has".' },
        { type: '+ → ?', question: 'Ubah: "They have started the game."', answers: ['Do they start the game?', 'Are they started the game?', 'Have they started the game?', 'Did they started the game?'], correct: 2, explanation: 'Bentuk tanya dibuat dengan memindahkan "Have" ke depan subjek.' },
    ];
    const simpleQuizConfig = {
        quizContainer: 'quiz-container-simple',
        question: 'question-simple',
        answers: 'answers-simple',
        feedback: 'feedback-simple',
        nextBtn: 'next-btn-simple',
        progressBar: 'progress-bar-simple',
        qCounter: 'question-counter-simple',
        totalQ: 'total-questions-simple',
        score: 'score-simple',
        resultsContainer: 'results-container-simple',
        finalScore: 'final-score-simple',
        resultMessage: 'result-message-simple',
        restartBtn: 'restart-btn-simple',
    };
    new Quiz('simple-exercise', simpleExerciseQuestions, simpleQuizConfig);

    const continuousExerciseQuestions = [
        { type: '+', question: 'He ___ (work) here for ten years.', answers: ['has been working', 'has worked', 'is working', 'have been working'], correct: 0, explanation: 'Gunakan "has been working" untuk aksi yang dimulai di masa lalu dan masih berlanjut.' },
        { type: '+', question: 'They ___ (play) football since 2 PM.', answers: ['have played', 'are playing', 'have been playing', 'has been playing'], correct: 2, explanation: 'Gunakan "have been playing" untuk menekankan durasi aksi.' },
        { type: '-', question: 'I ___ (not feel) well lately.', answers: ['haven\'t been feeling', 'haven\'t felt', 'don\'t feel', 'am not feeling'], correct: 0, explanation: 'Gunakan "haven\'t been feeling" untuk kondisi yang berlangsung selama periode waktu terakhir.' },
        { type: '?', question: 'How long ___ you ___ (learn) Korean?', answers: ['have / been learning', 'have / learned', 'did / learn', 'are / learning'], correct: 0, explanation: 'Gunakan "have you been learning" untuk menanyakan durasi sebuah aksi.' },
        { type: '+ → -', question: 'Ubah: "She has been watching TV all day."', answers: ['She doesn\'t watch TV all day.', 'She hasn\'t been watching TV all day.', 'She isn\'t watching TV all day.', 'She not watching TV all day.'], correct: 1, explanation: 'Tambahkan "not" setelah "has" untuk membentuk kalimat negatif.' },
        { type: '+ → ?', question: 'Ubah: "We have been discussing the project."', answers: ['Have we been discussing the project?', 'Do we discuss the project?', 'Are we discussing the project?', 'Did we discuss the project?'], correct: 0, explanation: 'Pindahkan "Have" ke awal kalimat untuk membentuk pertanyaan.' },
    ];
    const continuousQuizConfig = {
        quizContainer: 'quiz-container-continuous',
        question: 'question-continuous',
        answers: 'answers-continuous',
        feedback: 'feedback-continuous',
        nextBtn: 'next-btn-continuous',
        progressBar: 'progress-bar-continuous',
        qCounter: 'question-counter-continuous',
        totalQ: 'total-questions-continuous',
        score: 'score-continuous',
        resultsContainer: 'results-container-continuous',
        finalScore: 'final-score-continuous',
        resultMessage: 'result-message-continuous',
        restartBtn: 'restart-btn-continuous',
    };
    new Quiz('continuous-exercise', continuousExerciseQuestions, continuousQuizConfig);

    const comprehensiveQuestions = [
        { question: 'Look! The floor is wet. It ___.', answers: ['has rained', 'has been raining'], correct: 1, explanation: 'Fokus pada akibat yang terlihat sekarang (lantai basah), jadi gunakan Continuous.' },
        { question: 'I ___ three cups of coffee this morning.', answers: ['have drunk', 'have been drinking'], correct: 0, explanation: 'Fokus pada jumlah/hasil (tiga cangkir), jadi gunakan Simple.' },
        { question: 'She ___ that book for weeks, but she hasn\'t finished it yet.', answers: ['has read', 'has been reading'], correct: 1, explanation: 'Fokus pada durasi aksi yang belum selesai, jadi gunakan Continuous.' },
        { question: 'How many times ___ you ___ that movie?', answers: ['have / seen', 'have / been seeing'], correct: 0, explanation: 'Menanyakan jumlah/pengalaman, jadi gunakan Simple.' },
        { question: '"You look tired." "Yes, I ___ well lately."', answers: ['haven\'t slept', 'haven\'t been sleeping'], correct: 1, explanation: 'Menjelaskan kondisi yang berlangsung selama periode waktu, jadi gunakan Continuous.' },
        { question: 'He ___ his key. He can\'t get into his house.', answers: ['has lost', 'has been losing'], correct: 0, explanation: 'Fokus pada hasil/akibat sekarang (tidak bisa masuk rumah), jadi gunakan Simple.' }
    ];
    const comprehensiveConfig = {
        quizContainer: 'quiz-container-comprehensive',
        question: 'question-comprehensive',
        answers: 'answers-comprehensive',
        feedback: 'feedback-comprehensive',
        nextBtn: 'next-btn-comprehensive',
        progressBar: 'progress-bar-comprehensive',
        qCounter: 'question-counter-comprehensive',
        totalQ: 'total-questions-comprehensive',
        score: 'score-comprehensive',
        resultsContainer: 'results-container-comprehensive',
        finalScore: 'final-score-comprehensive',
        resultMessage: 'result-message-comprehensive',
        restartBtn: 'restart-btn-comprehensive',
    };
    new Quiz('comprehensive-exercise', comprehensiveQuestions, comprehensiveConfig);

    const megaQuestions = [
        { type: 'Simple +', question: 'My parents ___ (visit) me several times.', answers: ['have visited', 'has visited'], correct: 0, explanation: 'Simple untuk aksi berulang di masa lalu.' },
        { type: 'Cont. +', question: 'I\'m tired because I ___ (study) all night.', answers: ['have studied', 'have been studying'], correct: 1, explanation: 'Continuous untuk menjelaskan penyebab dari kondisi sekarang (lelah).' },
        { type: 'Simple -', question: 'She ___ (not decide) on a major yet.', answers: ['hasn\'t decided', 'hasn\'t been deciding'], correct: 0, explanation: 'Simple untuk aksi tunggal yang belum terjadi.' },
        { type: 'Cont. ?', question: 'What ___ you ___ (do) since this morning?', answers: ['have / done', 'have / been doing'], correct: 1, explanation: 'Continuous untuk menanyakan durasi kegiatan.' },
        { type: 'Simple vs Cont.', question: 'He ___ (write) two books and he is working on another one.', answers: ['has written', 'has been writing'], correct: 0, explanation: 'Simple untuk menekankan hasil (dua buku).' },
    ];
    const megaConfig = {
        quizContainer: 'quiz-container-mega',
        question: 'question-mega',
        answers: 'answers-mega',
        feedback: 'feedback-mega',
        nextBtn: 'next-btn-mega',
        progressBar: 'progress-bar-mega',
        qCounter: 'question-counter-mega',
        totalQ: 'total-questions-mega',
        score: 'score-mega',
        resultsContainer: 'results-container-mega',
        finalScore: 'final-score-mega',
        resultMessage: 'result-message-mega',
        restartBtn: 'restart-btn-mega',
    };
    new Quiz('mega-exercise', megaQuestions, megaConfig);
});
