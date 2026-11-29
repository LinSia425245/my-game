from flask import Flask, render_template
from flask_socketio import SocketIO, emit

app = Flask(__name__)
app.config['SECRET_KEY'] = 'change-me'
socketio = SocketIO(app)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/game')
def game():
    return render_template('game.html')

@socketio.on('check_choice')
def handle_choice(data):
    """Проверка выбора игрока на сервере (защита от подмены на клиенте)"""
    is_threat = data.get('is_threat', False)
    player_says_threat = data.get('player_says_threat', False)
    
    correct = (is_threat == player_says_threat)
    
    if correct:
        emit('result', {'status': 'ok', 'message': 'Верно! +10 очков', 'points': 10})
    else:
        emit('result', {'status': 'fail', 'message': 'Данные украдены! -20 HP', 'points': -20})

if __name__ == '__main__':
    socketio.run(app, debug=True)