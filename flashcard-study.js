/**
 * Flashcard Study Logic
 * Handles XML parsing, quiz state management, and UI interactions.
 */

class QuizApp {
    constructor() {
        this.questions = [];
        this.currentIndex = 0;
        this.answered = false;
        this.score = 0;
        this.incorrectAnswers = [];

        // UI Elements
        this.uploadSection = document.getElementById('upload-section');
        this.quizContainer = document.getElementById('quiz-container');
        this.xmlInput = document.getElementById('xml-input');
        this.fileStatus = document.getElementById('file-status');
        this.questionText = document.getElementById('question-text');
        this.optionsGrid = document.getElementById('options-grid');
        this.progressBar = document.getElementById('progress-bar');
        this.stats = document.getElementById('stats');
        this.btnNext = document.getElementById('btn-next');

        this.init();
    }

    init() {
        this.xmlInput.addEventListener('change', (e) => this.handleFileSelect(e));
        this.btnNext.addEventListener('click', () => {
            if (this.currentIndex >= this.questions.length) {
                location.reload();
            } else {
                this.nextQuestion();
            }
        });
    }

    async handleFileSelect(event) {
        const files = event.target.files;
        if (!files.length) return;

        this.fileStatus.innerText = `Loading ${files.length} file(s)...`;
        this.questions = [];

        for (const file of files) {
            try {
                const text = await file.text();
                const parsedQuestions = this.parseXML(text);
                this.questions = [...this.questions, ...parsedQuestions];
            } catch (error) {
                console.error(`Error parsing ${file.name}:`, error);
            }
        }

        if (this.questions.length > 0) {
            this.shuffleArray(this.questions);
            this.startQuiz();
        } else {
            this.fileStatus.innerText = "No valid questions found in XML files.";
        }
    }

    parseXML(xmlString) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlString, "text/xml");
        const questionNodes = xmlDoc.getElementsByTagName("question");
        const extracted = [];

        for (let i = 0; i < questionNodes.length; i++) {
            const node = questionNodes[i];
            const text = node.getElementsByTagName("text")[0]?.textContent;
            const options = Array.from(node.getElementsByTagName("option")).map(opt => ({
                text: opt.textContent,
                isCorrect: opt.getAttribute("selected") === "true",
                value: opt.getAttribute("value")
            }));

            if (text && options.length > 0) {
                this.shuffleArray(options);
                extracted.push({ text, options });
            }
        }
        return extracted;
    }

    startQuiz() {
        this.currentIndex = 0;
        this.score = 0;
        this.incorrectAnswers = [];
        this.uploadSection.style.display = 'none';
        this.quizContainer.style.display = 'block';
        this.showQuestion();
    }

    showQuestion() {
        const question = this.questions[this.currentIndex];
        this.answered = false;
        this.btnNext.classList.remove('visible');

        // Update UI
        this.questionText.innerText = question.text;
        this.optionsGrid.innerHTML = '';

        question.options.forEach((option, index) => {
            const button = document.createElement('button');
            button.className = 'option-btn';
            button.innerText = option.text;
            button.onclick = () => this.handleAnswer(button, option.isCorrect);
            this.optionsGrid.appendChild(button);
        });

        this.updateProgress();
    }

    handleAnswer(selectedBtn, isCorrect) {
        if (this.answered) return;
        this.answered = true;

        const allButtons = this.optionsGrid.querySelectorAll('.option-btn');
        allButtons.forEach(btn => btn.disabled = true);

        if (isCorrect) {
            selectedBtn.classList.add('correct');
            this.score++;
        } else {
            selectedBtn.classList.add('wrong');

            // Record incorrect answer
            const question = this.questions[this.currentIndex];
            const correctOption = question.options.find(o => o.isCorrect);
            this.incorrectAnswers.push({
                question: question.text,
                userAnswer: selectedBtn.innerText,
                correctAnswer: correctOption ? correctOption.text : 'Unknown'
            });

            // Show correct answer
            const buttons = Array.from(this.optionsGrid.querySelectorAll('.option-btn'));
            const correctIndex = this.questions[this.currentIndex].options.findIndex(o => o.isCorrect);
            if (correctIndex !== -1) {
                buttons[correctIndex].classList.add('correct');
            }
        }

        this.btnNext.classList.add('visible');
    }

    nextQuestion() {
        this.currentIndex++;
        if (this.currentIndex < this.questions.length) {
            this.showQuestion();
        } else {
            this.showResults();
        }
    }

    updateProgress() {
        const total = this.questions.length;
        const current = this.currentIndex + 1;
        const percentage = (current / total) * 100;

        this.progressBar.style.width = `${percentage}%`;
        this.stats.innerText = `Question ${current} of ${total}`;
    }

    showResults() {
        const percentage = Math.round((this.score / this.questions.length) * 100);
        this.questionText.innerText = "Quiz Results";

        let resultsHTML = `
            <div class="results-summary">
                <div class="score-circle">
                    <span class="score-num">${this.score}/${this.questions.length}</span>
                    <span class="score-label">${percentage}%</span>
                </div>
            </div>
        `;

        if (this.incorrectAnswers.length > 0) {
            resultsHTML += `
                <div class="review-section">
                    <h3>Review Incorrect Answers</h3>
                    <div class="review-list">
                        ${this.incorrectAnswers.map(item => `
                            <div class="review-item">
                                <div class="review-q">${item.question}</div>
                                <div class="review-ans wrong">Your answer: ${item.userAnswer}</div>
                                <div class="review-ans correct">Correct answer: ${item.correctAnswer}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        } else {
            resultsHTML += `<p style="text-align: center; color: var(--success); font-size: 1.2rem; margin-top: 1rem;">Perfect Score! Well done.</p>`;
        }

        this.optionsGrid.innerHTML = resultsHTML;
        this.btnNext.innerText = "Restart Quiz";
        this.btnNext.classList.add('visible');
        this.progressBar.style.width = '100%';
        this.stats.innerText = 'Finished';

        // Increment currentIndex so the click handler knows we are finished
        this.currentIndex = this.questions.length;
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});
