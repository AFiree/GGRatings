let allGames = [];
let gamesLoadedOnce = false;

// =============================================
// ЛАБОРАТОРНАЯ РАБОТА №6
// Чтение и добавление игр в Firestore
// =============================================

// Ждём загрузки страницы
document.addEventListener('DOMContentLoaded', function () {
    console.log('✅ Страница загружена');

    waitForFirebase();
    setupAddGameForm();
    setupCardHandlers();
    setupEditForm();
    setupAuth();
    setupFilters();

    // Закрытие бургер-меню после выбора пункта
    const burgerToggle = document.getElementById('burger-toggle');
    const navItems = document.querySelectorAll('.main-nav a, .main-nav button');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if (burgerToggle) {
                burgerToggle.checked = false;
            }
        });
    });
});

// =============================================
// ОЖИДАНИЕ ИНИЦИАЛИЗАЦИИ FIREBASE
// =============================================

function waitForFirebase() {
    if (window.db) {
        console.log('✅ Firebase готов, начинаем загрузку игр');
        loadGames();
    } else {
        setTimeout(waitForFirebase, 100);
    }
}

// =============================================
// SKELETON SCREENS
// =============================================

function showSkeletons(count = 3) {
    const container = document.getElementById('games-container');

    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement('div');

        skeleton.className = 'skeleton-card';

        skeleton.innerHTML = `
            <div class="skeleton-image skeleton-shimmer"></div>
            <div class="skeleton-line medium skeleton-shimmer"></div>
            <div class="skeleton-line short skeleton-shimmer"></div>
            <div class="skeleton-line skeleton-shimmer"></div>
        `;

        container.appendChild(skeleton);
    }
}

// =============================================
// ЗАГРУЗКА ИГР ИЗ FIRESTORE
// =============================================

async function loadGames() {
    try {
        if (!gamesLoadedOnce) {
            showSkeletons();
        }

        const { collection, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        const gamesCollection = collection(window.db, 'games');

        console.log('📚 Запрашиваем игры из коллекции "games"...');

        const querySnapshot = await getDocs(gamesCollection);

        console.log('📦 Получено документов:', querySnapshot.size);

        const games = [];

        querySnapshot.forEach(function (doc) {
            games.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log('🎮 Игры:', games);

        allGames = games;

        applyFilters();

        gamesLoadedOnce = true;

    } catch (error) {
        console.error('❌ Ошибка при загрузке игр:', error);
        showError();
    }
}

// =============================================
// ЛАБОРАТОРНАЯ №11: ПРИМЕНЕНИЕ ФИЛЬТРОВ
// =============================================

function applyFilters() {
    const searchText = document
        .getElementById('search-input')
        .value
        .trim()
        .toLowerCase();

    const genre = document.getElementById('genre-filter').value;

    const ratingValue = document.getElementById('rating-filter').value;
    const minRating = ratingValue === '' ? null : Number(ratingValue);

    const sortType = document.getElementById('sort-filter').value;

    let filteredGames = allGames.filter(function (game) {
        const title = (game.title || '').toLowerCase();
        const gameGenre = (game.genre || '').toLowerCase();

        const matchesSearch =
            title.includes(searchText) ||
            gameGenre.includes(searchText);

        const matchesGenre =
            !genre || game.genre === genre;

        const matchesRating =
            minRating === null || Number(game.rating) >= minRating;

        return matchesSearch && matchesGenre && matchesRating;
    });

    switch (sortType) {
        case 'rating-desc':
            filteredGames.sort((a, b) => Number(b.rating) - Number(a.rating));
            break;

        case 'rating-asc':
            filteredGames.sort((a, b) => Number(a.rating) - Number(b.rating));
            break;

        case 'title-asc':
            filteredGames.sort((a, b) =>
                (a.title || '').localeCompare(b.title || '', 'ru')
            );
            break;

        case 'title-desc':
            filteredGames.sort((a, b) =>
                (b.title || '').localeCompare(a.title || '', 'ru')
            );
            break;
    }

    renderGames(filteredGames);

    document.getElementById('results-count').textContent =
        `Найдено: ${filteredGames.length}`;
}

function setupFilters() {
    const searchInput = document.getElementById('search-input');
    const genreFilter = document.getElementById('genre-filter');
    const ratingFilter = document.getElementById('rating-filter');
    const sortFilter = document.getElementById('sort-filter');
    const resetButton = document.getElementById('reset-filters');

    searchInput.addEventListener('input', applyFilters);
    genreFilter.addEventListener('change', applyFilters);
    ratingFilter.addEventListener('input', applyFilters);
    sortFilter.addEventListener('change', applyFilters);

    resetButton.addEventListener('click', function () {
        searchInput.value = '';
        genreFilter.value = '';
        ratingFilter.value = '';
        sortFilter.value = 'default';

        applyFilters();
    });
}

// =============================================
// ОТРИСОВКА КАРТОЧЕК ИГР
// =============================================

function renderGames(games) {
    const container = document.getElementById('games-container');

    container.innerHTML = '';

    if (games.length === 0) {
        container.innerHTML = '<p id="loading">Пока нет игр в базе данных</p>';
        return;
    }

    games.forEach(function (game) {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.dataset.id = game.id;

        card.innerHTML = `
            <img src="${game.imageUrl || 'https://via.placeholder.com/280x150'}"
                 alt="${game.title}"
                 class="game-image">

            <h3 class="game-title">${game.title}</h3>

            <p class="game-short">Жанр: ${game.genre || 'Не указан'}</p>

            <p class="game-rating">
                ⭐ Рейтинг: ${game.rating ?? 'Нет оценки'}/10
            </p>

            <div class="card-actions">
                <button class="edit-btn" data-id="${game.id}">
                    ✏️ Редактировать
                </button>

                <button class="delete-btn" data-id="${game.id}">
                    🗑️ Удалить
                </button>
            </div>
        `;

        container.appendChild(card);
    });

    console.log('✅ Отрисовано карточек:', games.length);
}


// =============================================
// ОБРАБОТЧИКИ КНОПОК КАРТОЧЕК
// =============================================

function setupCardHandlers() {
    const container = document.getElementById('games-container');

    container.addEventListener('click', function (event) {
        const deleteButton = event.target.closest('.delete-btn');
        const editButton = event.target.closest('.edit-btn');

        if (deleteButton) {
            const id = deleteButton.dataset.id;
            deleteGame(id);
        }

        if (editButton) {
            const id = editButton.dataset.id;
            openEditModal(id);
        }
    });
}

// =============================================
// УДАЛЕНИЕ ИГРЫ ИЗ FIRESTORE
// =============================================

async function deleteGame(id) {
    const confirmed = confirm(
        'Вы действительно хотите удалить эту игру?'
    );

    if (!confirmed) {
        return;
    }

    const card = document.querySelector(
        `.game-card[data-id="${CSS.escape(id)}"]`
    );

    const button = card?.querySelector('.delete-btn');

    try {
        if (!window.db) {
            throw new Error('Firebase ещё не готов.');
        }

        if (button) {
            button.disabled = true;
            button.textContent = 'Удаление...';
        }

        const { doc, deleteDoc } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        await deleteDoc(doc(window.db, 'games', id));

        console.log('✅ Игра успешно удалена:', id);

        allGames = allGames.filter(function (game) {
            return game.id !== id;
        });

        if (card) {
            card.style.transition = 'opacity 0.3s, transform 0.3s';
            card.style.opacity = '0';
            card.style.transform = 'scale(0.9)';

            setTimeout(function () {
                card.remove();

                const container = document.getElementById('games-container');

                if (!container.querySelector('.game-card')) {
                    container.innerHTML =
                        '<p id="loading">Пока нет игр в базе данных</p>';
                }
            }, 300);
        }

    } catch (error) {
        console.error('❌ Ошибка при удалении игры:', error);

        alert('Не удалось удалить игру. Проверьте консоль.');

        if (button) {
            button.disabled = false;
            button.textContent = '🗑️ Удалить';
        }
    }
}

// =============================================
// ОТКРЫТИЕ ОКНА РЕДАКТИРОВАНИЯ
// =============================================

async function openEditModal(id) {
    try {
        const { doc, getDoc } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        const gameRef = doc(window.db, 'games', id);
        const gameSnap = await getDoc(gameRef);

        if (!gameSnap.exists()) {
            alert('Игра не найдена в базе данных.');
            return;
        }

        const game = gameSnap.data();

        document.getElementById('edit-id').value = id;
        document.getElementById('edit-title').value = game.title || '';
        document.getElementById('edit-genre').value = game.genre || '';
        document.getElementById('edit-rating').value = game.rating ?? '';
        document.getElementById('edit-imageUrl').value = game.imageUrl || '';

        document.getElementById('edit-modal').style.display = 'flex';

        console.log('✏️ Загружены данные игры:', game);

    } catch (error) {
        console.error('❌ Ошибка при открытии редактора:', error);
        alert('Не удалось загрузить данные игры.');
    }
}

 // =============================================
 // НАСТРОЙКА ФОРМЫ РЕДАКТИРОВАНИЯ
 // =============================================

function setupEditForm() {
    const form = document.getElementById('edit-form');
    const modal = document.getElementById('edit-modal');
    const cancelButton = document.getElementById('cancel-edit');

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        const button = form.querySelector('.save-btn');

        const id = document.getElementById('edit-id').value;
        const title = document.getElementById('edit-title').value.trim();
        const genre = document.getElementById('edit-genre').value.trim();
        const rating = Number(document.getElementById('edit-rating').value);
        const imageUrl = document.getElementById('edit-imageUrl').value.trim();

        try {
            if (!window.db) {
                throw new Error('Firebase ещё не готов.');
            }

            if (!title || !genre || Number.isNaN(rating) || rating < 0 || rating > 10) {
                throw new Error('Проверьте правильность заполнения полей.');
            }

            button.disabled = true;
            button.textContent = 'Сохранение...';

            const { doc, updateDoc } = await import(
                'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
            );

            await updateDoc(doc(window.db, 'games', id), {
                title: title,
                genre: genre,
                rating: rating,
                imageUrl: imageUrl
            });

            console.log('✅ Игра успешно обновлена:', id);

            modal.style.display = 'none';

            await loadGames();

            alert('Игра успешно обновлена!');

        } catch (error) {
            console.error('❌ Ошибка при обновлении игры:', error);
            alert('Не удалось сохранить изменения. Проверьте консоль.');

        } finally {
            button.disabled = false;
            button.textContent = 'Сохранить';
        }
    });

    cancelButton.addEventListener('click', function () {
        modal.style.display = 'none';
    });

    modal.addEventListener('click', function (event) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            modal.style.display = 'none';
        }
    });
}

// =============================================
// НАСТРОЙКА ФОРМЫ ДОБАВЛЕНИЯ ИГР
// =============================================

function setupAddGameForm() {
    const form = document.getElementById('add-game-form');

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        const message = getFormMessage();
        const button = form.querySelector('button[type="submit"]');

        try {
            if (!window.db) {
                throw new Error('Firebase ещё не готов. Попробуйте позже.');
            }

            const title = document.getElementById('title').value.trim();
            const genre = document.getElementById('genre').value.trim();
            const rating = Number(document.getElementById('rating').value);
            const imageUrl = document.getElementById('imageUrl').value.trim();
            const releaseDate = document.getElementById('releaseDate').value;

            const gameData = {
                title: title,
                genre: genre,
                rating: rating,
                imageUrl: imageUrl,
                releaseDate: releaseDate
            };

            button.disabled = true;
            button.textContent = 'Сохранение...';

            const { collection, addDoc } = await import(
                'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
            );

            const docRef = await addDoc(
                collection(window.db, 'games'),
                gameData
            );

            console.log('✅ Игра успешно добавлена!');
            console.log('🆔 ID документа:', docRef.id);
            console.log('🎮 Данные игры:', gameData);

            form.reset();

            message.textContent = '✅ Игра успешно добавлена!';
            message.style.color = 'var(--green-btn)';

            await loadGames();

        } catch (error) {
            console.error('❌ Ошибка при добавлении игры:', error);

            message.textContent = '❌ Не удалось добавить игру. Проверьте консоль.';
            message.style.color = 'red';

        } finally {
            button.disabled = false;
            button.textContent = 'Сохранить игру';
        }
    });
}

// =============================================
// СООБЩЕНИЕ ФОРМЫ
// =============================================

function getFormMessage() {
    let message = document.getElementById('form-message');

    if (!message) {
        message = document.createElement('p');
        message.id = 'form-message';
        message.style.textAlign = 'center';
        message.style.fontWeight = '600';

        document.getElementById('add-game-form').appendChild(message);
    }

    return message;
}

// =============================================
// СООБЩЕНИЕ ОБ ОШИБКЕ ЗАГРУЗКИ
// =============================================

function showError() {
    const container = document.getElementById('games-container');

    container.innerHTML = `
        <p style="color: red;">
            ❌ Ошибка загрузки игр. Проверь консоль (F12).
        </p>
    `;
}

// =============================================
// ЛАБОРАТОРНАЯ №8: АВТОРИЗАЦИЯ
// =============================================

// ОЖИДАНИЕ ИНИЦИАЛИЗАЦИИ AUTH

async function waitForAuth() {
    while (!window.auth) {
        await new Promise(resolve => setTimeout(resolve, 100));
    }

    return window.auth;
}

// НАСТРОЙКА АВТОРИЗАЦИИ

async function setupAuth() {
    try {
        const auth = await waitForAuth();

        const { onAuthStateChanged } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
        );

        const modal = document.getElementById('auth-modal');
        const loginButton = document.getElementById('login-btn');
        const closeButton = document.getElementById('close-auth-modal');
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        const logoutButton = document.getElementById('logout-btn');

        loginButton.addEventListener('click', function () {
            modal.style.display = 'flex';
        });

        closeButton.addEventListener('click', function () {
            modal.style.display = 'none';
        });

        modal.addEventListener('click', function (event) {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                modal.style.display = 'none';
            }
        });

        setupAuthTabs();

        loginForm.addEventListener('submit', signIn);
        registerForm.addEventListener('submit', signUp);

        logoutButton.addEventListener('click', async function () {
            try {
                const { signOut } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                await signOut(auth);

                console.log('👋 Пользователь вышел из аккаунта');

            } catch (error) {
                console.error('❌ Ошибка выхода:', error);
                alert('Не удалось выйти из аккаунта.');
            }
        });

        onAuthStateChanged(auth, function (user) {
            updateAuthUI(user);

            const adminNavItem = document.getElementById('admin-nav-item');

            if (adminNavItem) {
                adminNavItem.style.display =
                    user && user.email === 'admin@gmail.com' ? 'list-item' : 'none';
            }
        });

        console.log('🔐 Авторизация успешно настроена!');

    } catch (error) {
        console.error('❌ Ошибка настройки авторизации:', error);
    }
}

// ПЕРЕКЛЮЧЕНИЕ ФОРМ

function setupAuthTabs() {
    const loginTab = document.getElementById('login-tab');
    const registerTab = document.getElementById('register-tab');

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    loginTab.addEventListener('click', function () {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');

        loginForm.style.display = 'block';
        registerForm.style.display = 'none';

        clearAuthMessage();
    });

    registerTab.addEventListener('click', function () {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');

        registerForm.style.display = 'block';
        loginForm.style.display = 'none';

        clearAuthMessage();
    });
}

// РЕГИСТРАЦИЯ

async function signUp(event) {
    event.preventDefault();

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    const button = event.currentTarget.querySelector('button[type="submit"]');

    try {
        const auth = await waitForAuth();

        if (!name) {
            throw new Error('Введите имя пользователя.');
        }

        button.disabled = true;
        button.textContent = 'Регистрация...';

        const { createUserWithEmailAndPassword, updateProfile } =
            await import(
                'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
            );

        const result = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await updateProfile(result.user, {
            displayName: name
        });

        console.log('✅ Пользователь зарегистрирован:', email);

        updateAuthUI(result.user);

        document.getElementById('auth-modal').style.display = 'none';

        document.getElementById('register-form').reset();

        clearAuthMessage();

    } catch (error) {
        console.error('❌ Ошибка регистрации:', error);
        showAuthMessage(getAuthErrorMessage(error), true);

    } finally {
        button.disabled = false;
        button.textContent = 'Зарегистрироваться';
    }
}

// ВХОД

async function signIn(event) {
    event.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const button = event.currentTarget.querySelector('button[type="submit"]');

    try {
        const auth = await waitForAuth();

        button.disabled = true;
        button.textContent = 'Вход...';

        const { signInWithEmailAndPassword } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
        );

        const result = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        console.log('✅ Пользователь вошёл:', email);

        updateAuthUI(result.user);

        document.getElementById('auth-modal').style.display = 'none';

        document.getElementById('login-form').reset();

        clearAuthMessage();

    } catch (error) {
        console.error('❌ Ошибка входа:', error);
        showAuthMessage(getAuthErrorMessage(error), true);

    } finally {
        button.disabled = false;
        button.textContent = 'Войти';
    }
}

// ОБНОВЛЕНИЕ ИНТЕРФЕЙСА

function updateAuthUI(user) {
    const loginButton = document.getElementById('login-btn');
    const userMenu = document.getElementById('user-menu');
    const userName = document.getElementById('user-name');
    const addGameWrapper = document.getElementById('add-game-wrapper');

    if (user) {
        loginButton.style.display = 'none';
        userMenu.style.display = 'flex';

        userName.textContent = user.displayName || user.email;

        addGameWrapper.style.display = 'block';

        console.log('👤 Авторизован:', user.displayName || user.email);

    } else {
        loginButton.style.display = 'block';
        userMenu.style.display = 'none';

        userName.textContent = '';

        addGameWrapper.style.display = 'none';

        console.log('🔒 Пользователь не авторизован');
    }
}

// ОБРАБОТКА ОШИБОК FIREBASE

function getAuthErrorMessage(error) {
    switch (error.code) {
        case 'auth/email-already-in-use':
            return 'Этот адрес электронной почты уже зарегистрирован.';

        case 'auth/invalid-email':
            return 'Введите корректный адрес электронной почты.';

        case 'auth/weak-password':
            return 'Пароль слишком слабый. Используйте минимум 6 символов.';

        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
            return 'Неверная электронная почта или пароль.';

        case 'auth/too-many-requests':
            return 'Слишком много попыток. Попробуйте позже.';

        case 'auth/network-request-failed':
            return 'Ошибка сети. Проверьте подключение к интернету.';

        default:
            return error.message || 'Произошла неизвестная ошибка.';
    }
}

// СООБЩЕНИЯ АВТОРИЗАЦИИ

function showAuthMessage(message, isError = false) {
    const element = document.getElementById('auth-message');

    element.textContent = message;
    element.style.color = isError ? '#b52b2b' : 'var(--green-btn)';
}

function clearAuthMessage() {
    const element = document.getElementById('auth-message');
    element.textContent = '';
}

// =============================================
// ЛАБОРАТОРНАЯ №9: ЛИДЕРБОРД
// =============================================

// ==========================================
// ЗАГРУЗКА ТОП-10 РЕКОРДОВ
// ==========================================

async function loadLeaderboard(gameFilter = '') {
    const tbody = document.getElementById('leaderboard-body');

    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Загрузка...</td></tr>';

    try {
        const { collection, query, orderBy, limit, where, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        let q;

        if (gameFilter) {
            q = query(
                collection(window.db, 'scores'),
                where('gameTitle', '==', gameFilter),
                orderBy('score', 'desc'),
                limit(10)
            );
        } else {
            q = query(
                collection(window.db, 'scores'),
                orderBy('score', 'desc'),
                limit(10)
            );
        }

        const querySnapshot = await getDocs(q);

        const scores = [];

        querySnapshot.forEach(function(doc) {
            scores.push(doc.data());
        });

        console.log('🏆 Загружено рекордов:', scores.length);

        renderLeaderboard(scores);

    } catch (error) {
        console.error('❌ Ошибка загрузки лидерборда:', error);

        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: #c0392b;">
                    ❌ Ошибка загрузки рекордов: ${error.message}
                </td>
            </tr>
        `;
    }
}

// ==========================================
// ОТРИСОВКА ТАБЛИЦЫ
// ==========================================

function renderLeaderboard(scores) {
    const tbody = document.getElementById('leaderboard-body');

    if (!tbody) return;

    if (scores.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center;">
                    Пока нет рекордов
                </td>
            </tr>
        `;
        return;
    }

    const medals = ['🥇', '🥈', '🥉'];

    tbody.innerHTML = '';

    scores.forEach(function(score, index) {
        const tr = document.createElement('tr');

        const place = index < 3
            ? medals[index] + ' ' + (index + 1)
            : index + 1;

        const cells = [
            place,
            score.playerName,
            Number(score.score).toLocaleString(),
            score.gameTitle
        ];

        cells.forEach(function(value, cellIndex) {
            const td = document.createElement('td');

            if (cellIndex === 0 || cellIndex === 2) {
                const strong = document.createElement('strong');
                strong.textContent = value;
                td.appendChild(strong);
            } else {
                td.textContent = value;
            }

            tr.appendChild(td);
        });

        tbody.appendChild(tr);
    });
}

// ==========================================
// ДОБАВЛЕНИЕ НОВОГО РЕКОРДА
// ==========================================

function setupScoreForm() {
    const scoreForm = document.getElementById('score-form');

    if (!scoreForm) return;

    scoreForm.addEventListener('submit', async function(event) {
        event.preventDefault();

        const playerName = document.getElementById('player-name').value.trim();
        const score = parseInt(document.getElementById('player-score').value);
        const gameTitle = document.getElementById('game-title').value;

        if (!playerName || isNaN(score) || score < 0 || !gameTitle) {
            alert('❌ Проверьте правильность заполнения полей!');
            return;
        }

        try {
            const { collection, addDoc } = await import(
                'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
            );

            await addDoc(collection(window.db, 'scores'), {
                playerName: playerName,
                score: score,
                gameTitle: gameTitle,
                createdAt: new Date()
            });

            console.log('✅ Рекорд добавлен!');

            alert('✅ Рекорд успешно добавлен!');

            scoreForm.reset();

            const filter = document.getElementById('leaderboard-game-filter').value;

            await loadLeaderboard(filter);

        } catch (error) {
            console.error('❌ Ошибка добавления рекорда:', error);
            alert('❌ Ошибка: ' + error.message);
        }
    });
}

// ==========================================
// ИНИЦИАЛИЗАЦИЯ ЛИДЕРБОРДА
// ==========================================

function setupLeaderboard() {
    setupScoreForm();

    const gameFilter = document.getElementById('leaderboard-game-filter');

    if (gameFilter) {
        gameFilter.addEventListener('change', function() {
            loadLeaderboard(this.value);
        });
    }

    const waitForDatabase = setInterval(function() {
        if (window.firebaseReady && window.db) {
            clearInterval(waitForDatabase);
            loadLeaderboard();
        }
    }, 100);
}

document.addEventListener('DOMContentLoaded', function() {
    setupLeaderboard();
});
