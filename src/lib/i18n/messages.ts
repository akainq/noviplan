export type Locale = 'ru' | 'en';

export type MessageKey =
  | 'meta.description'
  | 'common.user'
  | 'common.loading'
  | 'common.cancel'
  | 'common.create'
  | 'common.createLoading'
  | 'common.logout'
  | 'locale.ru'
  | 'locale.en'
  | 'auth.login.subtitle'
  | 'auth.login.password'
  | 'auth.login.submit'
  | 'auth.login.submitLoading'
  | 'auth.login.noAccount'
  | 'auth.login.register'
  | 'auth.login.invalidCredentials'
  | 'auth.register.subtitle'
  | 'auth.register.name'
  | 'auth.register.namePlaceholder'
  | 'auth.register.password'
  | 'auth.register.passwordPlaceholder'
  | 'auth.register.submit'
  | 'auth.register.submitLoading'
  | 'auth.register.hasAccount'
  | 'auth.register.login'
  | 'workspaces.title'
  | 'workspaces.subtitle'
  | 'workspaces.createWorkspace'
  | 'workspaces.name'
  | 'workspaces.namePlaceholder'
  | 'workspaces.loading'
  | 'sidebar.inviteMember'
  | 'sidebar.switchWorkspace'
  | 'sidebar.overview'
  | 'sidebar.tasks'
  | 'sidebar.projects'
  | 'sidebar.board'
  | 'sidebar.backlog'
  | 'sidebar.sprints'
  | 'sidebar.diagram'
  | 'sidebar.settings'
  | 'sidebar.inviteTeam'
  | 'sidebar.inviteDescription'
  | 'sidebar.createInviteLink'
  | 'sidebar.creating'
  | 'sidebar.copy'
  | 'sidebar.copied'
  | 'sidebar.createNewLink'
  | 'sidebar.enableMcp'
  | 'mcp.title'
  | 'mcp.description'
  | 'mcp.statusEnabled'
  | 'mcp.statusDisabled'
  | 'mcp.tokenHint'
  | 'mcp.generateToken'
  | 'mcp.rotateToken'
  | 'mcp.revokeToken'
  | 'mcp.generatedToken'
  | 'mcp.generatedTokenHint'
  | 'mcp.copyToken'
  | 'mcp.copyConfig'
  | 'mcp.configTitle'
  | 'mcp.close'
  | 'mcp.errorLoad'
  | 'mcp.errorGenerate'
  | 'mcp.errorRevoke'
  | 'column.dropTaskHere'
  | 'priority.low'
  | 'priority.medium'
  | 'priority.high'
  | 'priority.urgent';

export const messages: Record<Locale, Record<MessageKey, string>> = {
  ru: {
    'meta.description': 'Минималистичная система управления проектами',
    'common.user': 'Пользователь',
    'common.loading': 'Загрузка...',
    'common.cancel': 'Отмена',
    'common.create': 'Создать',
    'common.createLoading': 'Создание...',
    'common.logout': 'Выйти',
    'locale.ru': 'Русский',
    'locale.en': 'English',
    'auth.login.subtitle': 'Войдите в аккаунт',
    'auth.login.password': 'Пароль',
    'auth.login.submit': 'Войти',
    'auth.login.submitLoading': 'Вход...',
    'auth.login.noAccount': 'Нет аккаунта?',
    'auth.login.register': 'Зарегистрироваться',
    'auth.login.invalidCredentials': 'Неверный email или пароль',
    'auth.register.subtitle': 'Создайте аккаунт',
    'auth.register.name': 'Имя',
    'auth.register.namePlaceholder': 'Иван Иванов',
    'auth.register.password': 'Пароль',
    'auth.register.passwordPlaceholder': 'Минимум 6 символов',
    'auth.register.submit': 'Зарегистрироваться',
    'auth.register.submitLoading': 'Регистрация...',
    'auth.register.hasAccount': 'Уже есть аккаунт?',
    'auth.register.login': 'Войти',
    'workspaces.title': 'Рабочие пространства',
    'workspaces.subtitle': 'Выберите workspace или создайте новый',
    'workspaces.createWorkspace': 'Создать workspace',
    'workspaces.name': 'Название',
    'workspaces.namePlaceholder': 'Моя команда',
    'workspaces.loading': 'Загрузка...',
    'sidebar.inviteMember': 'Пригласить участника',
    'sidebar.switchWorkspace': 'Сменить workspace',
    'sidebar.overview': 'Обзор',
    'sidebar.tasks': 'Задачи',
    'sidebar.projects': 'Проекты',
    'sidebar.board': 'Доска',
    'sidebar.backlog': 'Бэклог',
    'sidebar.sprints': 'Спринты',
    'sidebar.diagram': 'Диаграмма',
    'sidebar.settings': 'Настройки',
    'sidebar.inviteTeam': 'Пригласить в команду',
    'sidebar.inviteDescription':
      'Создайте ссылку-приглашение. Любой зарегистрированный пользователь сможет присоединиться к «{workspaceName}» по этой ссылке. Действует 7 дней.',
    'sidebar.createInviteLink': 'Создать ссылку',
    'sidebar.creating': 'Создание...',
    'sidebar.copy': 'Копировать',
    'sidebar.copied': 'Скопировано',
    'sidebar.createNewLink': 'Создать новую ссылку',
    'sidebar.enableMcp': 'Enable MCP',
    'mcp.title': 'MCP доступ для IDE',
    'mcp.description':
      'Создайте MCP токен для подключения IDE клиента к вашему аккаунту.',
    'mcp.statusEnabled': 'MCP включен',
    'mcp.statusDisabled': 'MCP отключен',
    'mcp.tokenHint': 'Текущий токен: {tokenHint}',
    'mcp.generateToken': 'Сгенерировать токен',
    'mcp.rotateToken': 'Ротировать токен',
    'mcp.revokeToken': 'Отключить MCP',
    'mcp.generatedToken': 'Новый токен',
    'mcp.generatedTokenHint':
      'Сохраните токен сейчас. После закрытия он больше не будет показан.',
    'mcp.copyToken': 'Копировать токен',
    'mcp.copyConfig': 'Копировать конфиг',
    'mcp.configTitle': 'Конфигурация MCP клиента',
    'mcp.close': 'Закрыть',
    'mcp.errorLoad': 'Не удалось загрузить состояние MCP',
    'mcp.errorGenerate': 'Не удалось создать токен',
    'mcp.errorRevoke': 'Не удалось отключить MCP',
    'column.dropTaskHere': 'Перетащите задачу сюда',
    'priority.low': 'Низкий',
    'priority.medium': 'Средний',
    'priority.high': 'Высокий',
    'priority.urgent': 'Срочный',
  },
  en: {
    'meta.description': 'Minimalist project management system',
    'common.user': 'User',
    'common.loading': 'Loading...',
    'common.cancel': 'Cancel',
    'common.create': 'Create',
    'common.createLoading': 'Creating...',
    'common.logout': 'Log out',
    'locale.ru': 'Russian',
    'locale.en': 'English',
    'auth.login.subtitle': 'Sign in to your account',
    'auth.login.password': 'Password',
    'auth.login.submit': 'Sign in',
    'auth.login.submitLoading': 'Signing in...',
    'auth.login.noAccount': 'No account yet?',
    'auth.login.register': 'Sign up',
    'auth.login.invalidCredentials': 'Invalid email or password',
    'auth.register.subtitle': 'Create your account',
    'auth.register.name': 'Name',
    'auth.register.namePlaceholder': 'John Doe',
    'auth.register.password': 'Password',
    'auth.register.passwordPlaceholder': 'At least 6 characters',
    'auth.register.submit': 'Sign up',
    'auth.register.submitLoading': 'Creating account...',
    'auth.register.hasAccount': 'Already have an account?',
    'auth.register.login': 'Sign in',
    'workspaces.title': 'Workspaces',
    'workspaces.subtitle': 'Choose a workspace or create a new one',
    'workspaces.createWorkspace': 'Create workspace',
    'workspaces.name': 'Name',
    'workspaces.namePlaceholder': 'My team',
    'workspaces.loading': 'Loading...',
    'sidebar.inviteMember': 'Invite member',
    'sidebar.switchWorkspace': 'Switch workspace',
    'sidebar.overview': 'Overview',
    'sidebar.tasks': 'Tasks',
    'sidebar.projects': 'Projects',
    'sidebar.board': 'Board',
    'sidebar.backlog': 'Backlog',
    'sidebar.sprints': 'Sprints',
    'sidebar.diagram': 'Timeline',
    'sidebar.settings': 'Settings',
    'sidebar.inviteTeam': 'Invite to team',
    'sidebar.inviteDescription':
      'Create an invite link. Any registered user can join "{workspaceName}" using this link. The link expires in 7 days.',
    'sidebar.createInviteLink': 'Create link',
    'sidebar.creating': 'Creating...',
    'sidebar.copy': 'Copy',
    'sidebar.copied': 'Copied',
    'sidebar.createNewLink': 'Create new link',
    'sidebar.enableMcp': 'Enable MCP',
    'mcp.title': 'MCP access for IDE',
    'mcp.description':
      'Create an MCP token to connect an IDE client to your account.',
    'mcp.statusEnabled': 'MCP enabled',
    'mcp.statusDisabled': 'MCP disabled',
    'mcp.tokenHint': 'Current token: {tokenHint}',
    'mcp.generateToken': 'Generate token',
    'mcp.rotateToken': 'Rotate token',
    'mcp.revokeToken': 'Disable MCP',
    'mcp.generatedToken': 'New token',
    'mcp.generatedTokenHint':
      'Save this token now. It will not be shown again after closing.',
    'mcp.copyToken': 'Copy token',
    'mcp.copyConfig': 'Copy config',
    'mcp.configTitle': 'MCP client configuration',
    'mcp.close': 'Close',
    'mcp.errorLoad': 'Failed to load MCP status',
    'mcp.errorGenerate': 'Failed to generate token',
    'mcp.errorRevoke': 'Failed to disable MCP',
    'column.dropTaskHere': 'Drop a task here',
    'priority.low': 'Low',
    'priority.medium': 'Medium',
    'priority.high': 'High',
    'priority.urgent': 'Urgent',
  },
};
