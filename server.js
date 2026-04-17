const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

// 1. Ініціалізація Firebase Admin за допомогою завантаженого ключа
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const app = express();

// Дозволяємо фронтенду робити запити до сервера
app.use(cors());
// Дозволяємо серверу читати JSON-дані з фронтенду
app.use(express.json());

// ==========================================
// МАРШРУТИ ЗГІДНО З ВАРІАНТОМ 15
// ==========================================

// 1. POST-маршрут: Збереження оцінки пройденого тесту
app.post('/api/scores', async (req, res) => {
    try {
        const { userId, score, totalQuestions } = req.body;
        
        if (!userId) return res.status(400).json({ error: "Користувач не авторизований" });

        // Записуємо в колекцію test_results
        await db.collection('test_results').add({
            userId: userId,
            score: score,
            totalQuestions: totalQuestions,
            date: admin.firestore.FieldValue.serverTimestamp()
        });

        res.status(200).json({ message: "Оцінку успішно збережено в базі!" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2. GET-маршрут: Отримання середньої оцінки користувача
app.get('/api/scores/average/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Шукаємо всі тести конкретного користувача
        const snapshot = await db.collection('test_results').where('userId', '==', userId).get();

        if (snapshot.empty) {
            return res.status(200).json({ average: 0, testsTaken: 0 });
        }

        let totalScore = 0;
        let count = 0;

        // Рахуємо суму всіх оцінок
        snapshot.forEach(doc => {
            totalScore += doc.data().score;
            count++;
        });

        // Вираховуємо середнє арифметичне
        const average = (totalScore / count).toFixed(1); // залишаємо 1 знак після коми
        
        res.status(200).json({ average: average, testsTaken: count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Запуск сервера
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Сервер успішно запущено на порту http://localhost:${PORT}`);
});