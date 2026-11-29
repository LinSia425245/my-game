// static/game.js
const socket = io();

let hp = 100;
let score = 0;
let currentEvent = null;
let questionsAnswered = 0; 
const MAX_QUESTIONS = 10;  
let timerInterval;          // Сюда сохраним сам таймер
const TIME_PER_QUESTION = 5; // Сколько секунд дается на ответ
const events = [
    { text: 'Письмо от "банка": "Подтвердите пароль по ссылке"', threat: true },
    { text: 'Письмо от коллеги: "Отправил отчёт во вложении"', threat: false },
    { text: 'Окно: "Ваш компьютер заражён! Скачайте антивирус"', threat: true },
    { text: 'Обновление Windows из официального источника', threat: false },
    { text: 'СМС: "Код подтверждения 1234 — никому не говорите"', threat: true },
    { text: 'Уведомление: "Резервная копия завершена"', threat: false },
];

// Функция для перемешивания массива (колоды)
function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  // Пока остаются элементы для перемешивания
  while (currentIndex != 0) {
    // Выбираем случайный элемент
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    // И меняем его местами с текущим
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
}

// Создаем перемешанную "колоду" из наших вопросов
let deck = shuffle([...events]);

function nextEvent() {
    if (questionsAnswered >= MAX_QUESTIONS) {
        endGame(true);
        return;
    }

    if (deck.length === 0) {
        deck = shuffle([...events]);
    }

    currentEvent = deck.pop(); 
    document.getElementById('event-text').textContent = currentEvent.text;
const eventBox = document.getElementById('event-box');
eventBox.style.animation = 'none';
eventBox.offsetHeight; /* Трюк, чтобы браузер перезапустил анимацию */
eventBox.style.animation = null;
    document.getElementById('message').textContent = '';
    
    // Запускаем таймер для нового вопроса
    startTimer();
}

function startTimer() {
    let timeLeft = TIME_PER_QUESTION;
    const timerElement = document.getElementById('timer');
    timerElement.textContent = `⏳ Осталось: ${timeLeft} сек.`;
    
    // Останавливаем старый таймер, если он был
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        timeLeft--;
        timerElement.textContent = `⏳ Осталось: ${timeLeft} сек.`;

        if (timeLeft <= 0) {
            clearInterval(timerInterval); // Останавливаем таймер
            handleTimeout();              // Время вышло!
        }
    }, 1000); // 1000 миллисекунд = 1 секунда
}

function stopTimer() {
    clearInterval(timerInterval);
    document.getElementById('timer').textContent = ''; // Убираем текст таймера
}

function handleTimeout() {
    hp -= 10;
    document.getElementById('hp').textContent = Math.max(0, hp);
    document.getElementById('message').textContent = '⏰ Время вышло! Хакер украл часть данных (-10 HP)';
    
    if (hp <= 0) {
        endGame(false); // Проигрыш
    } else {
        // Даем полсекунды, чтобы игрок прочитал сообщение, и даем следующий вопрос
        setTimeout(nextEvent, 1500); 
    }
}

function sendChoice(playerSaysThreat) {
    if (!currentEvent) return;
    stopTimer(); // <--- ДОБАВИЛИ ЭТУ СТРОЧКУ
    
    socket.emit('check_choice', {
        is_threat: currentEvent.threat,
        player_says_threat: playerSaysThreat
    });
}

socket.on('result', (data) => {
    document.getElementById('message').textContent = data.message;
    questionsAnswered++; 
    
    if (data.status === 'ok') {
        score += data.points;
    } else {
        hp += data.points;
    }
    
    document.getElementById('score').textContent = score;
    document.getElementById('hp').textContent = Math.max(0, hp);
    
    if (hp <= 0) {
        endGame(false); 
    } else {
        setTimeout(nextEvent, 1500); // Ждем 1.5 секунды перед новым вопросом
    }
});

function endGame(isVictory) {
    stopTimer(); // Останавливаем таймер
    
    const gameScreen = document.getElementById('game-screen');
    const gameOverScreen = document.getElementById('game-over-screen');
    
    // 1. Запускаем анимацию исчезновения игрового экрана
    gameScreen.classList.add('fade-out');
    
    // 2. Ждем 500 миллисекунд (пока идет анимация), затем меняем экраны
    setTimeout(() => {
        gameScreen.style.display = 'none';
        gameScreen.classList.remove('fade-out'); // Убираем класс на будущее
        
        // Настраиваем текст
        const title = document.getElementById('result-title');
        const text = document.getElementById('result-text');
        
        if (isVictory) {
            title.textContent = "🏆 Уровень пройден!";
            title.style.color = "#4ade80"; 
            text.textContent = "Ты успешно отбился от хакера! Твои данные в безопасности.";
        } else {
            title.textContent = "💀 Взлом завершен!";
            title.style.color = "#ef4444";
            text.textContent = "Хакер украл твои данные. Будь внимательнее в следующий раз!";
        }
        
        document.getElementById('final-score').textContent = score;
        
        // 3. Показываем экран итогов и запускаем анимацию появления
        gameOverScreen.style.display = 'block';
        gameOverScreen.classList.add('fade-in');
        
    }, 500); // 500 мс = 0.5 секунды
}
nextEvent()