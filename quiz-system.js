// PBAC Training Course - Quiz System
// ====================================================

class QuizSystem {
    constructor() {
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.score = 0;
        this.quizContainer = null;
        this.quizDisplay = null;
        this.weakConcepts = [];
        this.correctCount = 0;
        this.timeLeft = 0;
        this.timer = null;
        this.startTime = null;
        this.timeLimit = 0;
        this._lastQuiz = null; // snapshot for restart after endQuiz clears state

        // T5.7 - shuffle maps: question display order -> original index,
        // and per-question: option display index -> original option index.
        // This lets us keep weakConcept/correct tracking stable across restarts
        // while preventing memorization by position.
        this.questionOrder = [];
        this.optionOrder = []; // array of maps, indexed by display position
        this.orderState = [];
        this.questionTimes = [];
        this._shownIdx = null;
        this._shownAt = null;

        // Learning analytics (aggregate only, no PII): capped history of quiz
        // attempts with per-question outcomes, for difficulty calibration.
        // Persisted to localStorage; exported/imported via course progress.
        this.attempts = [];
        this._attemptsKey = 'pbacQuizAttempts';
        this._maxAttempts = 200;

        this.init();
    }

    init() {
        this.quizContainer = document.getElementById('quizContainer');
        try {
            const raw = localStorage.getItem(this._attemptsKey);
            if (raw) {
                const arr = JSON.parse(raw);
                if (Array.isArray(arr)) this.attempts = arr.slice(-this._maxAttempts);
            }
        } catch (e) { /* private mode etc — analytics degrade silently */ }
    }

    _saveAttempts() {
        try {
            localStorage.setItem(this._attemptsKey, JSON.stringify(this.attempts.slice(-this._maxAttempts)));
        } catch (e) { /* quota — analytics degrade silently */ }
    }

    // Replace local attempt history (used by progress import).
    importAttempts(arr) {
        if (!Array.isArray(arr)) return;
        this.attempts = arr.filter(a => a && typeof a === 'object').slice(-this._maxAttempts);
        this._saveAttempts();
    }

    // Fisher-Yates shuffle. Returns a new array.
    _shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // Cancel any in-progress quiz (used when switching lessons).
    // Resets ALL quiz state: activeCount/_lastScore/score/weakConcepts would
    // otherwise leak a previous lesson's sampled review into a cleared panel.
    cancelQuiz() {
        this._flushQuestionTime && this._flushQuestionTime();
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.questionTimes = [];
        this._shownIdx = null;
        this._shownAt = null;
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this._lastQuiz = null;
        this._lastScore = null;
        this.questionOrder = [];
        this.optionOrder = [];
        this.orderState = [];
        // Phase 3 Task 6: per-question timing (ms) for discrimination data.
        this.questionTimes = [];
        this._shownIdx = null;
        this._shownAt = null;
        this.activeCount = null;
        this.score = 0;
        this.weakConcepts = [];
        this.correctCount = 0;
        this.timeLeft = 0;
        this.startTime = null;
        this.timeLimit = 0;
        if (this.quizContainer) {
            this.quizContainer.innerHTML = '';
            this.quizContainer.classList.remove('show');
        }
    }

    startQuiz(quiz) {
        if (!quiz || !quiz.questions || quiz.questions.length === 0) {
            console.error('Cannot start quiz: missing questions', quiz);
            return;
        }

        // Clear any previous timer/quiz
        this.cancelQuiz();

        this.currentQuiz = quiz;
        this._lastQuiz = quiz;
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.weakConcepts = [];
        this.correctCount = 0;
        this.timeLeft = quiz.timeLimit || 300;
        this.timeLimit = quiz.timeLimit || 300;

        // T-bank - Sample a subset when the quiz carries a bank larger than
        // sampleSize (course convention: bank of 8, sampled quiz of 5, so
        // memorization by position/order fails and passingScore math stays
        // on the 0/20/40/60/80/100 ladder of 5 questions).
        const n = quiz.questions.length;
        const sampleN = (quiz.sampleSize && quiz.sampleSize > 0 && quiz.sampleSize < n)
            ? quiz.sampleSize : n;
        this.activeCount = sampleN;
        this.questionOrder = this._shuffle([...Array(n).keys()]).slice(0, sampleN);
        this.optionOrder = this.questionOrder.map(origIdx => {
            const q = quiz.questions[origIdx];
            const opts = q.options;
            return this._shuffle([...Array(opts.length).keys()]);
        });
        // userAnswers[i] shape depends on the question type (Phase 3 Task 5):
        //   multiple-choice : display option index (number) | null
        //   multi-select    : array of selected display indices | null
        //   ordering        : array of display indices in chosen order | null
        // We map display indices back to original option indices via
        // optionOrder at scoring time. Sized to the SAMPLED count, not the bank.
        this.userAnswers = new Array(sampleN).fill(null);
        // orderState[i] = current arrangement (display indices) for ordering
        // questions; starts as the displayed (shuffled) order.
        this.orderState = this.optionOrder.map(m => m.map((_, i) => i));
        // Per-question time accumulation (ms), aligned with display order
        this.questionTimes = new Array(sampleN).fill(0);
        this._shownIdx = null;
        this._shownAt = null;

        // Start timer
        this.startTime = Date.now();
        this.updateTimer();
        this.timer = setInterval(() => this.updateTimer(), 1000);

        // Show quiz in panel
        if (this.quizContainer) {
            this.quizContainer.innerHTML = this.getQuizHTML();
            this.quizContainer.classList.add('show');
            // Now display the first question with proper event listeners
            this.displayQuestion();
        }

        console.log(`Started quiz: ${quiz.title} (shuffled)`);
    }

    // Resolve the original question given the current (shuffled) display position
    _origQuestion(displayIdx) {
        const origIdx = this.questionOrder[displayIdx];
        return this.currentQuiz.questions[origIdx];
    }

    // Resolve the original option object the user picked, given (displayIdx, pickedDisplayIdx)
    _origOption(displayIdx, pickedDisplayIdx) {
        const q = this._origQuestion(displayIdx);
        const optionMap = this.optionOrder[displayIdx];
        const origOptionIdx = optionMap[pickedDisplayIdx];
        return q.options[origOptionIdx];
    }

    updateTimer() {
        if (!this.currentQuiz) return;

        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        this.timeLeft = Math.max(0, this.timeLimit - elapsed);

        const timerDisplay = document.getElementById('quizTimer');
        if (timerDisplay) {
            const minutes = Math.floor(this.timeLeft / 60);
            const seconds = this.timeLeft % 60;
            timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }

        if (this.timeLeft <= 0) {
            this.endQuiz();
        }
    }

    // Phase 3 Task 6: flush elapsed time into the previously shown question.
    _flushQuestionTime() {
        if (this._shownAt !== null && this._shownIdx !== null && this.questionTimes && this._shownIdx < this.questionTimes.length) {
            this.questionTimes[this._shownIdx] += Date.now() - this._shownAt;
        }
        this._shownAt = null;
        this._shownIdx = null;
    }

    displayQuestion() {
        if (!this.currentQuiz) return;
        this._flushQuestionTime();

        const question = this._origQuestion(this.currentQuestionIndex);
        const questionElement = document.getElementById('quizQuestion');
        const optionsElement = document.getElementById('quizOptions');
        const progressElement = document.getElementById('quizProgress');
        const timerElement = document.getElementById('quizTimer');

        if (questionElement && optionsElement) {
            // Update question (use the shuffled question for this slot)
            questionElement.innerHTML = `
                <h3>${question.question}</h3>
                ${question.type === 'multiple-choice' ? '' : ''}
            `;

            // Update progress
            if (progressElement) {
                progressElement.textContent = `Question ${this.currentQuestionIndex + 1} of ${this.activeCount || this.currentQuiz.questions.length}`;
            }

            // Update timer
            if (timerElement) {
                const minutes = Math.floor(this.timeLeft / 60);
                const seconds = this.timeLeft % 60;
                timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            }

            // Update navigation buttons
            this.updateNavigation();

            // Add click handlers (this will rebuild the options HTML and add event listeners)
            this.addOptionHandlers();
        }
        // start the clock on this question (flushed when display changes or quiz ends)
        this._shownIdx = this.currentQuestionIndex;
        this._shownAt = Date.now();
    }

    _escAttr(s) {
        return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Phase 3 Task 5: type-aware scoring. `displayAns` is the stored answer in
    // display-index form (number for multiple-choice, array for multi-select /
    // ordering); `optionMap` maps display index -> original option index.
    _isCorrectAnswer(q, displayAns, optionMap) {
        if (displayAns === null || displayAns === undefined) return false;
        const type = q.type || 'multiple-choice';
        if (type === 'multi-select') {
            if (!Array.isArray(displayAns)) return false;
            const chosen = new Set(displayAns.map(d => optionMap[d]));
            const correctSet = new Set(q.options.map((o, i) => (o.isCorrect ? i : -1)).filter(i => i >= 0));
            if (chosen.size !== correctSet.size) return false;
            for (const c of chosen) if (!correctSet.has(c)) return false;
            return true;
        }
        if (type === 'ordering') {
            if (!Array.isArray(displayAns) || displayAns.length !== q.options.length) return false;
            const orig = displayAns.map(d => optionMap[d]);
            for (let i = 0; i < orig.length; i++) if (orig[i] !== i) return false;
            return true;
        }
        const option = q.options[optionMap[displayAns]];
        return !!(option && option.isCorrect);
    }

    addOptionHandlers() {
        // Remove existing event listeners by recreating the HTML
        const optionsContainer = document.getElementById('quizOptions');
        if (!optionsContainer) return;

        const currentQIndex = this.currentQuestionIndex;
        const question = this._origQuestion(currentQIndex);
        const optionMap = this.optionOrder[currentQIndex];
        const quizSystem = this;
        const qType = question.type || 'multiple-choice';

        // ---- multi-select: toggle any number of options; scored all-or-nothing
        if (qType === 'multi-select') {
            const selected = Array.isArray(this.userAnswers[currentQIndex]) ? this.userAnswers[currentQIndex] : [];
            let html = `<div class="quiz-hint" style="font-size:0.75rem; color:var(--text-muted); margin-bottom:0.4rem;">Select all that apply.</div>`;
            optionMap.forEach((origOptionIdx, displayIdx) => {
                const option = question.options[origOptionIdx];
                const letter = String.fromCharCode(65 + displayIdx);
                const isSel = selected.includes(displayIdx);
                html += `
                    <div class="quiz-option${isSel ? ' selected' : ''}" data-index="${displayIdx}" data-question="${currentQIndex}" role="checkbox" aria-checked="${isSel}" tabindex="0" aria-label="Option ${letter}: ${this._escAttr(option.text)}">
                        <span class="option-letter">${letter}</span>
                        <span class="quiz-option-label">${option.text}</span>
                    </div>`;
            });
            optionsContainer.innerHTML = html;
            optionsContainer.querySelectorAll('.quiz-option').forEach(option => {
                const handleToggle = function(e) {
                    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
                    if (e.type === 'keydown') e.preventDefault();
                    const displayIdx = parseInt(this.dataset.index, 10);
                    let arr = Array.isArray(quizSystem.userAnswers[currentQIndex]) ? quizSystem.userAnswers[currentQIndex].slice() : [];
                    if (arr.includes(displayIdx)) arr = arr.filter(d => d !== displayIdx);
                    else arr.push(displayIdx);
                    quizSystem.userAnswers[currentQIndex] = arr.length ? arr : null;
                    quizSystem.addOptionHandlers();
                    const again = optionsContainer.querySelector(`.quiz-option[data-index="${displayIdx}"]`);
                    if (again) again.focus();
                };
                option.addEventListener('click', handleToggle);
                option.addEventListener('keydown', handleToggle);
            });
            return;
        }

        // ---- ordering: arrange items with ▲/▼ buttons; scored exact match
        if (qType === 'ordering') {
            if (!Array.isArray(this.orderState[currentQIndex])) {
                this.orderState[currentQIndex] = optionMap.map((_, i) => i);
            }
            const order = this.orderState[currentQIndex];
            let html = `<div class="quiz-hint" style="font-size:0.75rem; color:var(--text-muted); margin-bottom:0.4rem;">Arrange the steps into the correct order (top to bottom).</div>`;
            order.forEach((displayIdx, pos) => {
                const option = question.options[optionMap[displayIdx]];
                const safeText = this._escAttr(option.text);
                html += `
                    <div class="quiz-option quiz-order-item" data-pos="${pos}" style="cursor:default; display:flex; align-items:center; gap:0.35rem;">
                        <span class="option-letter">${pos + 1}</span>
                        <span class="quiz-option-label" style="flex:1;">${option.text}</span>
                        <button type="button" class="btn-small order-btn" data-move="up" data-pos="${pos}" ${pos === 0 ? 'disabled' : ''} aria-label="Move &quot;${safeText}&quot; up">▲</button>
                        <button type="button" class="btn-small order-btn" data-move="down" data-pos="${pos}" ${pos === order.length - 1 ? 'disabled' : ''} aria-label="Move &quot;${safeText}&quot; down">▼</button>
                    </div>`;
            });
            optionsContainer.innerHTML = html;
            optionsContainer.querySelectorAll('.order-btn').forEach(btn => {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    const pos = parseInt(this.dataset.pos, 10);
                    const dir = this.dataset.move;
                    const cur = quizSystem.orderState[currentQIndex].slice();
                    const swap = dir === 'up' ? pos - 1 : pos + 1;
                    if (swap < 0 || swap >= cur.length) return;
                    [cur[pos], cur[swap]] = [cur[swap], cur[pos]];
                    quizSystem.orderState[currentQIndex] = cur;
                    quizSystem.userAnswers[currentQIndex] = cur.slice();
                    quizSystem.addOptionHandlers();
                    const nextPos = swap;
                    const btnNext = optionsContainer.querySelector(`.order-btn[data-move="${dir}"][data-pos="${nextPos}"]`);
                    if (btnNext && !btnNext.disabled) btnNext.focus();
                });
            });
            return;
        }

        // ---- multiple-choice: existing immediate feedback behaviour (unchanged)
        // Rebuild the options HTML from the SHUFFLED display order
        let optionsHTML = '';
        optionMap.forEach((origOptionIdx, displayIdx) => {
            const option = question.options[origOptionIdx];
            const letter = String.fromCharCode(65 + displayIdx);
            const isSelected = this.userAnswers[currentQIndex] === displayIdx;
            const isAnswered = this.userAnswers[currentQIndex] !== null;

            let classes = 'quiz-option';
            if (isAnswered) {
                if (isSelected) {
                    classes += ' selected';
                    if (option.isCorrect) {
                        classes += ' correct';
                    } else {
                        classes += ' incorrect';
                    }
                } else if (option.isCorrect) {
                    // This is the correct answer but not selected
                    classes += ' correct-unselected';
                }
            } else if (isSelected) {
                classes += ' selected';
            }

            optionsHTML += `
                <div class="${classes}" data-index="${displayIdx}" data-question="${currentQIndex}" role="button" tabindex="0" aria-label="Option ${letter}: ${option.text}">
                    <span class="option-letter">${letter}</span>
                    <span class="quiz-option-label">${option.text}</span>
                </div>
            `;
        });

        // Replace the entire options container HTML
        optionsContainer.innerHTML = optionsHTML;

        // Now add event listeners to the new options
        const newOptions = optionsContainer.querySelectorAll('.quiz-option');

        newOptions.forEach(option => {
            const handleSelect = function(e) {
                // Allow keyboard activation (Enter / Space) and mouse click
                if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
                if (e.type === 'keydown') e.preventDefault();

                if (quizSystem.userAnswers[currentQIndex] !== null) return;

                // displayIdx = the SHUFFLED position the user clicked. We store
                // this and map back to the original option via optionOrder at scoring time.
                const displayIdx = parseInt(this.dataset.index, 10);
                quizSystem.userAnswers[currentQIndex] = displayIdx;

                // Track weak concept if the picked (original) option is incorrect
                const q = quizSystem._origQuestion(currentQIndex);
                const origOpt = q.options[quizSystem.optionOrder[currentQIndex][displayIdx]];
                if (!origOpt.isCorrect) {
                    if (q.concept && !quizSystem.weakConcepts.includes(q.concept)) {
                        quizSystem.weakConcepts.push(q.concept);
                    }
                }

                // Re-render options to show selected/correct/incorrect states
                quizSystem.addOptionHandlers();
            };
            option.addEventListener('click', handleSelect);
            option.addEventListener('keydown', handleSelect);
        });
    }

    updateNavigation() {
        if (!this.currentQuiz) return;
        const n = this.activeCount || this.currentQuiz.questions.length;
        const prevBtn = document.getElementById('quizPrev');
        const nextBtn = document.getElementById('quizNext');
        const submitBtn = document.getElementById('quizSubmit');

        if (prevBtn) {
            prevBtn.style.display = this.currentQuestionIndex > 0 ? 'inline-flex' : 'none';
        }

        if (nextBtn && submitBtn) {
            if (this.currentQuestionIndex < n - 1) {
                nextBtn.style.display = 'inline-flex';
                submitBtn.style.display = 'none';
            } else {
                nextBtn.style.display = 'none';
                submitBtn.style.display = 'inline-flex';
            }
        }
    }

    nextQuestion() {
        if (!this.currentQuiz) return;
        const n = this.activeCount || this.currentQuiz.questions.length;
        if (this.currentQuestionIndex < n - 1) {
            this.currentQuestionIndex++;
            this.displayQuestion();
        }
    }

    prevQuestion() {
        if (!this.currentQuiz) return;
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.displayQuestion();
        }
    }

    endQuiz() {
        // Clear timer
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        // Phase 3 Task 6: account for the currently-shown question's time
        this._flushQuestionTime();

        // Deduplicate weak concepts (single source of truth is the click handler)
        const weakConcepts = [...new Set(this.weakConcepts)];

        // Map DISPLAY-position answers back to ORIGINAL option indices to score
        // against the canonical quiz. Scoring is type-aware (Phase 3 Task 5).
        let correctCount = 0;
        const numQuestions = this.activeCount || this.currentQuiz.questions.length;
        const userOriginalAnswers = [];
        this.userAnswers.forEach((displayAns, displayQIdx) => {
            const origQuestionIdx = this.questionOrder[displayQIdx];
            const q = this.currentQuiz.questions[origQuestionIdx];
            if (displayAns === null) {
                userOriginalAnswers.push(null);
                if (q.concept && !weakConcepts.includes(q.concept)) {
                    weakConcepts.push(q.concept);
                }
                return;
            }
            const isCorrect = this._isCorrectAnswer(q, displayAns, this.optionOrder[displayQIdx]);
            // Orig option index only meaningful for multiple-choice (kept for
            // the spaced-repetition review); array answers carry no single index.
            const origOptionIdx = (q.type || 'multiple-choice') === 'multiple-choice'
                ? this.optionOrder[displayQIdx][displayAns]
                : null;
            userOriginalAnswers.push({ origQuestionIdx, origOptionIdx, correct: isCorrect });
            if (isCorrect) {
                correctCount++;
            } else if (q.concept && !weakConcepts.includes(q.concept)) {
                // Non-MC types decide correctness at scoring time, so weak-concept
                // tracking belongs here for any wrong answer (deduped above).
                weakConcepts.push(q.concept);
            }
        });

        const finalScore = Math.round((correctCount / numQuestions) * 100);
        const totalQuestions = numQuestions;
        const correct = correctCount;
        const incorrect = totalQuestions - correct;

        this.correctCount = correct;
        this.score = finalScore;
        this.weakConcepts = weakConcepts;
        // Save score-state for review mode (T5.8) so reviewers can re-display
        // every question with the user's pick + the correct answer + explanation.
        this._lastScore = {
            quiz: this._lastQuiz,
            questionOrder: this.questionOrder.slice(),
            optionOrder: this.optionOrder.map(m => m.slice()),
            userAnswers: this.userAnswers.slice(),
            userOriginalAnswers,
            score: finalScore,
            correct,
            incorrect,
            weakConcepts
        };

        const quizSnapshot = this._lastQuiz;

        // Learning analytics: one compact record per attempt. Per-question
        // outcomes use ORIGINAL bank indices so results aggregate across
        // shuffles; unanswered (timeout) counts as a miss.
        try {
            const lessonId = (window.course && window.course.currentLessonId) || null;
            this.attempts.push({
                lesson: lessonId,
                quiz: quizSnapshot && quizSnapshot.id ? quizSnapshot.id : null,
                ts: new Date().toISOString(),
                score: finalScore,
                dur: this.startTime ? Math.max(0, Math.round((Date.now() - this.startTime) / 1000)) : null,
                n: totalQuestions,
                // t = seconds spent on that display question (Phase 3 Task 6)
                q: userOriginalAnswers.map((a, i) => a
                    ? { q: a.origQuestionIdx, c: a.correct ? 1 : 0, p: a.origOptionIdx, t: Math.round((this.questionTimes[i] || 0) / 1000) }
                    : { q: this.questionOrder[i], c: 0, p: null, t: Math.round((this.questionTimes[i] || 0) / 1000) })
            });
            if (this.attempts.length > this._maxAttempts) {
                this.attempts = this.attempts.slice(-this._maxAttempts);
            }
            this._saveAttempts();
        } catch (e) { /* analytics must never break the quiz */ }

        // Show results
        if (this.quizContainer) {
            this.quizContainer.innerHTML = this.getResultsHTML(finalScore, correct, incorrect, quizSnapshot, numQuestions);
        }

        // Notify course system
        if (window.course) {
            const currentLessonId = window.course.currentLessonId;
            if (currentLessonId) {
                window.course.markLessonComplete(currentLessonId, finalScore, this.weakConcepts);
                window.course.adaptiveLearning(this.weakConcepts);
            }
        }

        // Reset state but keep _lastQuiz + _lastScore so restart / review work.
        // activeCount is only valid while currentQuiz != null (cancelQuiz nulls
        // both; guards below re-check currentQuiz first).
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.orderState = [];

        console.log(`Quiz completed. Score: ${finalScore}%, Weak concepts: ${this.weakConcepts.join(', ')}`);
    }

    // Phase 3 Task 5: type-aware review body shared by showReview().
    // `optMap` maps display index -> original option index for this question.
    _reviewQuestionBody(question, optMap, displayAns) {
        const type = question.type || 'multiple-choice';
        let html = '';
        if (type === 'multi-select') {
            const selectedOrig = new Set(Array.isArray(displayAns) ? displayAns.map(d => optMap[d]) : []);
            optMap.forEach((origIdx, dIdx) => {
                const opt = question.options[origIdx];
                const letter = String.fromCharCode(65 + dIdx);
                let cls = 'quiz-option';
                let marker = '';
                if (opt.isCorrect) {
                    cls += ' correct';
                    marker = selectedOrig.has(origIdx) ? ' ✓ correct (selected)' : ' ✓ correct (missed)';
                } else if (selectedOrig.has(origIdx)) {
                    cls += ' incorrect';
                    marker = ' ✗ your answer';
                }
                html += `<div class="${cls}" style="cursor:default;"><span class="option-letter">${letter}</span><span class="quiz-option-label">${opt.text}${marker}</span></div>`;
            });
            if (displayAns === null) html += `<p style="color: #fecaca; font-size: 0.8rem;">You skipped this question.</p>`;
            return html;
        }
        if (type === 'ordering') {
            html += `<p style="font-size:0.8rem; color: var(--text-muted); margin: 0.25rem 0;">Correct order:</p>`;
            question.options.forEach((opt, i) => {
                html += `<div class="quiz-option correct" style="cursor:default;"><span class="option-letter">${i + 1}</span><span class="quiz-option-label">${opt.text}</span></div>`;
            });
            if (Array.isArray(displayAns)) {
                const yours = displayAns.map(d => question.options[optMap[d]].text).join(' → ');
                html += `<p style="color: var(--text-secondary); font-size: 0.8rem; margin-top:0.5rem;"><strong>Your order:</strong> ${yours}</p>`;
            } else {
                html += `<p style="color: #fecaca; font-size: 0.8rem;">You skipped this question.</p>`;
            }
            return html;
        }
        // multiple-choice (unchanged)
        const origOptIdx = displayAns === null ? null : optMap[displayAns];
        const correctOrigIdx = question.options.findIndex(o => o.isCorrect);
        optMap.forEach((origOptIdx2, dIdx) => {
            const opt = question.options[origOptIdx2];
            const letter = String.fromCharCode(65 + dIdx);
            let cls = 'quiz-option';
            let marker = '';
            if (origOptIdx2 === correctOrigIdx) { cls += ' correct'; marker = ' ✓ correct'; }
            if (origOptIdx === origOptIdx2 && opt.isCorrect) { /* already correct */ }
            else if (origOptIdx === origOptIdx2 && !opt.isCorrect) { cls += ' incorrect'; marker = ' ✗ your answer'; }
            html += `<div class="${cls}" style="cursor:default;"><span class="option-letter">${letter}</span><span class="quiz-option-label">${opt.text}${marker}</span></div>`;
        });
        if (displayAns === null) {
            // #fecaca (not --ai-red #ef4444): 5.2:1 on --surface-light, WCAG AA
            // for small text. axe caught the red-on-slate failure in the
            // missed-review state; same latent bug fixed here proactively.
            html += `<p style="color: #fecaca; font-size: 0.8rem;">You skipped this question.</p>`;
        }
        return html;
    }

    // T5.8 - Review mode: render every question with the user's pick, the
    // correct answer, and the per-question explanation. Reuses _lastScore.
    showReview() {
        const last = this._lastScore;
        if (!last || !last.quiz) {
            if (this.quizContainer) this.quizContainer.innerHTML = '<p>No quiz to review yet. Take a quiz first.</p>';
            return;
        }
        const q = last.quiz;
        let html = `<div class="quiz-results"><h3>📋 Review: ${q.title}</h3>`;
        last.questionOrder.forEach((origQIdx, displayQIdx) => {
            const question = q.questions[origQIdx];
            const optMap = last.optionOrder[displayQIdx];
            const displayAns = last.userAnswers[displayQIdx];

            html += `<div style="margin: 1rem 0; padding: 0.75rem; background: var(--surface-light); border-radius: 6px;">`;
            html += `<p style="font-weight:600;">Q${displayQIdx + 1}. ${question.question}</p>`;
            html += this._reviewQuestionBody(question, optMap, displayAns);
            if (question.explanation) {
                html += `<p style="color: var(--text-secondary); font-size: 0.85rem; margin-top:0.5rem;"><strong>Explanation:</strong> ${question.explanation}</p>`;
            }
            html += `</div>`;
        });
        html += `<button class="btn-secondary" onclick="quiz.closeReview()" style="margin-top:1rem;width:100%;">Back to results</button>`;
        html += `</div>`;
        if (this.quizContainer) this.quizContainer.innerHTML = html;
    }

    closeReview() {
        // Re-render the results screen from _lastScore
        const last = this._lastScore;
        if (!last || !last.quiz) return;
        if (this.quizContainer) {
            this.quizContainer.innerHTML = this.getResultsHTML(last.score, last.correct, last.incorrect, last.quiz, last.questionOrder.length);
        }
    }

    // ---- Spaced-repetition review queue (Task 10 of the Dec 2026 remediation
    // plan). Attempts already record per-question outcomes; this turns the
    // not-yet-recovered ones into a study list ACROSS ALL lessons. Queue
    // membership is the recovery tracker: a question drops out when a future
    // attempt answers it correctly. No PII; same localStorage caps.
    _missedQueue(limit = 15) {
        const latest = new Map(); // "lessonId|bankIdx" -> most recent outcome
        for (const a of this.attempts) {
            if (!a || !a.lesson || !Array.isArray(a.q)) continue;
            for (const r of a.q) {
                if (!r || typeof r.q !== 'number') continue;
                const key = a.lesson + '|' + r.q;
                const prev = latest.get(key);
                if (!prev || String(a.ts || '') >= String(prev.ts || '')) {
                    latest.set(key, {
                        c: r.c,
                        // 'legacy' records (pre-Task-10) have no `p` key at all —
                        // keep that distinct from `p: null` (answered-by-timeout)
                        p: ('p' in r ? r.p : undefined),
                        ts: a.ts || '',
                        quizId: a.quiz || null
                    });
                }
            }
        }
        const queue = [];
        for (const [key, v] of latest) {
            if (v.c === 0) {
                const sep = key.indexOf('|');
                queue.push({ lessonId: key.slice(0, sep), qIdx: Number(key.slice(sep + 1)), ...v });
            }
        }
        queue.sort((x, y) => String(y.ts).localeCompare(String(x.ts)));
        return { total: queue.length, items: queue.slice(0, limit) };
    }

    getMissedCount() {
        try { return this._missedQueue(1).total; } catch (e) { return 0; }
    }

    showMissedReview() {
        if (!this.quizContainer) return;
        const { total, items } = this._missedQueue(15);
        this.quizContainer.classList.add('show');
        if (!items.length) {
            this.quizContainer.innerHTML = `
                <div class="quiz-results">
                    <h3>🔁 Review Missed Questions</h3>
                    <p>No missed questions on record yet. Complete a quiz and anything you miss lands here
                    until a future attempt answers it correctly — the queue IS the recovery tracker.</p>
                    <button class="btn-secondary" onclick="quiz.closeMissedReview()" style="margin-top:1rem;width:100%;">Close</button>
                </div>`;
            return;
        }
        let html = `
            <div class="quiz-results">
                <h3>🔁 Review Missed Questions</h3>
                <p>${total} question${total === 1 ? '' : 's'} last answered incorrectly across the course.` +
                (total > items.length ? ` Showing the ${items.length} most recent.` : '') +
                ` They leave this list when a future attempt gets them right.</p>`;
        for (const item of items) {
            const lesson = (window.course && window.course.findLesson) ? window.course.findLesson(item.lessonId) : null;
            const quiz = lesson && lesson.quiz;
            const question = quiz && Array.isArray(quiz.questions) ? quiz.questions[item.qIdx] : null;
            if (!question) continue; // stale record (bank changed) — skip silently
            html += `<div style="margin: 1rem 0; padding: 0.75rem; background: var(--surface-light); border-radius: 6px;">`;
            html += `<p style="font-size: 0.75rem; color: var(--text-muted); margin: 0 0 0.25rem;">${(lesson && lesson.title) || item.lessonId} · concept: ${question.concept || '—'}</p>`;
            html += `<p style="font-weight:600;">${question.question}</p>`;
            const qtype = question.type || 'multiple-choice';
            if (qtype === 'multi-select') {
                question.options.forEach((opt, oi) => {
                    const letter = String.fromCharCode(65 + oi);
                    const cls = 'quiz-option' + (opt.isCorrect ? ' correct' : '');
                    const marker = opt.isCorrect ? ' ✓ correct' : '';
                    html += `<div class="${cls}" style="cursor:default;"><span class="option-letter">${letter}</span><span class="quiz-option-label">${opt.text}${marker}</span></div>`;
                });
            } else if (qtype === 'ordering') {
                question.options.forEach((opt, oi) => {
                    html += `<div class="quiz-option correct" style="cursor:default;"><span class="option-letter">${oi + 1}</span><span class="quiz-option-label">${opt.text}</span></div>`;
                });
            } else {
                question.options.forEach((opt, oi) => {
                    let cls = 'quiz-option';
                    let marker = '';
                    if (opt.isCorrect) { cls += ' correct'; marker = ' ✓ correct'; }
                    else if (item.p === oi) { cls += ' incorrect'; marker = ' ✗ your last answer'; }
                    const letter = String.fromCharCode(65 + oi);
                    html += `<div class="${cls}" style="cursor:default;"><span class="option-letter">${letter}</span><span class="quiz-option-label">${opt.text}${marker}</span></div>`;
                });
                if (item.p === null) {
                    html += `<p style="color: #fecaca; font-size: 0.8rem;">You did not answer this one (skipped or timed out).</p>`;
                }
            }
            if (question.explanation) {
                html += `<p style="color: var(--text-secondary); font-size: 0.85rem; margin-top:0.5rem;"><strong>Explanation:</strong> ${question.explanation}</p>`;
            }
            html += `</div>`;
        }
        html += `<button class="btn-secondary" onclick="quiz.closeMissedReview()" style="margin-top:1rem;width:100%;">Back</button></div>`;
        this.quizContainer.innerHTML = html;
    }

    closeMissedReview() {
        const last = this._lastScore;
        if (last && last.quiz && this.quizContainer) {
            this.quizContainer.innerHTML = this.getResultsHTML(last.score, last.correct, last.incorrect, last.quiz, last.questionOrder.length);
        } else if (this.quizContainer) {
            this.quizContainer.innerHTML = '';
            this.quizContainer.classList.remove('show');
        }
    }

    getQuizHTML() {
        if (!this.currentQuiz) return '';

        // First paint uses the first SAMPLED question (displayQuestion() takes
        // over immediately after, via _origQuestion mapping). Options render
        // from optionOrder (shuffled display order) so there is no flash of
        // bank order and no click-window mis-score.
        const question = this._origQuestion(this.currentQuestionIndex);
        const optMap = this.optionOrder[this.currentQuestionIndex] || question.options.map((_, i) => i);
        const total = this.activeCount || this.currentQuiz.questions.length;

        return `
            <div class="quiz-display">
                <div class="quiz-header">
                    <div>
                        <div class="quiz-title">${this.currentQuiz.title}</div>
                        <div class="quiz-info">
                            <span id="quizProgress">Question 1 of ${total}</span>
                            <span>Passing: ${this.currentQuiz.passingScore}%</span>
                            <span>Time: <span id="quizTimer">${Math.floor(this.timeLeft/60)}:${(this.timeLeft%60).toString().padStart(2,'0')}</span></span>
                        </div>
                    </div>
                </div>

                <div class="quiz-question" id="quizQuestion">
                    <h3>${question.question}</h3>
                </div>

                <div class="quiz-options" id="quizOptions">
                    ${(question.type || 'multiple-choice') === 'multiple-choice' ? optMap.map((origIdx, displayIdx) => {
                        const option = question.options[origIdx];
                        const letter = String.fromCharCode(65 + displayIdx);
                        return `
                            <div class="quiz-option" data-index="${displayIdx}" data-question="${this.currentQuestionIndex}" role="button" tabindex="0" aria-label="Option ${letter}: ${option.text}">
                                <span class="option-letter">${letter}</span>
                                <span class="quiz-option-label">${option.text}</span>
                            </div>
                        `;
                    }).join('') : ''}
                </div>

                <div class="quiz-navigation">
                    <button class="btn-secondary" id="quizPrev" onclick="quiz.prevQuestion()">← Previous</button>
                    <div style="flex: 1;"></div>
                    <button class="btn-secondary" id="quizNext" onclick="quiz.nextQuestion()">Next →</button>
                    <button class="btn-primary" id="quizSubmit" onclick="quiz.endQuiz()" style="display: none;">Submit Quiz</button>
                </div>
            </div>
        `;
    }

    getResultsHTML(score, correct, incorrect, quiz, totalOverride) {
        // Use the passed-in quiz snapshot if available (endQuiz nulls this.currentQuiz)
        const q = quiz || this.currentQuiz;
        if (!q) return '<div class="quiz-results"><p>Quiz session ended.</p></div>';

        const passed = score >= q.passingScore;
        // totalOverride carries the SAMPLED count (bank may be larger).
        const total = totalOverride || q.questions.length;
        // Spaced-repetition entry point (Task 10): cross-lesson missed queue.
        const missedN = this.getMissedCount();

        let feedback = '';
        if (score >= 90) {
            feedback = `🌟 Excellent work! You've mastered this topic.`;
        } else if (score >= 75) {
            feedback = `👍 Good job! You have a solid understanding.`;
        } else if (score >= q.passingScore) {
            feedback = `✅ You passed! Consider reviewing the weak areas below.`;
        } else {
            feedback = `🔄 Keep practicing! Review the concepts and try again.`;
        }

        // Concept jump (Task 12): weak concepts link to their owning lesson.
        const weakList = this.weakConcepts.length > 0 ?
            `<div class="weak-areas">
                <h4>📋 Areas to Review:</h4>
                <ul>${this.weakConcepts.map(c => {
                    const safe = String(c).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
                    return `<li><a href="#" class="concept-link" data-concept="${safe}" title="Jump to the lesson that owns this concept">${c}</a></li>`;
                }).join('')}</ul>
             </div>` : '';

        return `
            <div class="quiz-results">
                <div class="quiz-score" style="color: ${passed ? 'var(--ai-green)' : 'var(--ai-red)'};">${score}%</div>
                <div class="quiz-feedback">
                    <strong>${feedback}</strong><br>
                    ${correct} of ${total} correct
                </div>
                ${weakList}
                <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                    <button class="btn-primary" onclick="quiz.restartQuiz()" style="flex: 1;">
                        ${passed ? 'Continue' : 'Try Again'}
                    </button>
                    <button class="btn-secondary" onclick="quiz.showReview()" style="flex: 1;" aria-label="Review every question with explanations">
                        📋 Review answers
                    </button>
                </div>
                ${missedN > 0 ? `<button class="btn-secondary" onclick="quiz.showMissedReview()" style="width:100%; margin-top:0.5rem;" aria-label="Review missed questions across all lessons">🔁 Review missed questions (${missedN})</button>` : ''}
            </div>
        `;
    }

    // Restart the most recent quiz from the snapshot kept in _lastQuiz
    restartQuiz() {
        if (this._lastQuiz) {
            this.startQuiz(this._lastQuiz);
        } else if (this.currentQuiz) {
            this.startQuiz(this.currentQuiz);
        } else {
            console.warn('No quiz to restart');
            if (this.quizContainer) {
                this.quizContainer.innerHTML = '<p>No quiz available to restart.</p>';
            }
        }
    }
}

// Initialize quiz system
window.quiz = new QuizSystem();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = QuizSystem;
}
