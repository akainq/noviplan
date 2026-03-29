export type Locale = 'ru' | 'en';

export type MessageKey =
  | 'meta.description'
  | 'common.user'
  | 'common.loading'
  | 'common.error'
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
  | 'sidebar.roadmap'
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
  | 'priority.urgent'
  | 'sidebar.ideas'
  | 'ideas.title'
  | 'ideas.newIdea'
  | 'ideas.statusDraft'
  | 'ideas.statusEvaluating'
  | 'ideas.statusResearching'
  | 'ideas.statusDecided'
  | 'ideas.statusPromoted'
  | 'ideas.statusRejected'
  | 'ideas.statusPaused'
  | 'ideas.goal'
  | 'ideas.goalPlaceholder'
  | 'ideas.promote'
  | 'ideas.reject'
  | 'ideas.pause'
  | 'ideas.decisionNote'
  | 'ideas.decisionNotePlaceholder'
  | 'ideas.promoteConfirm'
  | 'ideas.tasks'
  | 'ideas.artifacts'
  | 'ideas.comments'
  | 'ideas.tabOverview'
  | 'ideas.tabValidation'
  | 'ideas.newTask'
  | 'ideas.newArtifact'
  | 'ideas.executorHuman'
  | 'ideas.executorAgent'
  | 'ideas.artifactResearch'
  | 'ideas.artifactDocument'
  | 'ideas.artifactAnalysis'
  | 'ideas.artifactBrief'
  | 'ideas.artifactOther'
  | 'ideas.promotedToProject'
  | 'ideas.noIdeas'
  | 'ideas.passport'
  | 'ideas.description'
  | 'ideas.priority'
  | 'ideas.status'
  | 'ideas.author'
  | 'ideas.projectName'
  | 'ideas.projectPrefix'
  | 'ideas.delete'
  | 'ideas.deleteConfirm'
  | 'ideas.save'
  | 'ideas.send'
  | 'ideas.taskStatusTodo'
  | 'ideas.taskStatusInProgress'
  | 'ideas.taskStatusReview'
  | 'ideas.taskStatusDone'
  | 'ideas.agentSkill'
  | 'ideas.agentSkillBrainstorm'
  | 'ideas.agentSkillPlan'
  | 'ideas.agentSkillExecute'
  | 'ideas.agentSkillRevise'
  | 'ideas.agentStatusIdle'
  | 'ideas.agentStatusQueued'
  | 'ideas.agentStatusRunning'
  | 'ideas.agentStatusDone'
  | 'ideas.agentStatusFailed'
  | 'ideas.agentRerun'
  | 'ideas.agentResult'
  | 'ideas.agentActions'
  | 'ideas.agentRunBrainstorm'
  | 'ideas.agentRunPlan'
  | 'ideas.agentRunExecute'
  | 'ideas.agentBrainstormDesc'
  | 'ideas.agentPlanDesc'
  | 'ideas.agentExecuteDesc'
  | 'ideas.agentRunning'
  | 'ideas.agentProducedBy'
  | 'ideas.agentNoResult'
  | 'ideas.artifactEditing'
  | 'ideas.artifactDeleteConfirm'
  | 'ideas.artifactContent'
  | 'ideas.artifactType'
  | 'ideas.agentPrompt'
  | 'ideas.agentPromptPlaceholder'
  | 'ideas.agentPromptHint'
  | 'ideas.agentLaunch'
  | 'ideas.agentUserInstruction'
  | 'ideas.sendToAgent'
  | 'ideas.agentRevising'
  | 'ideas.revisionFeedback'
  | 'ideas.revisionStarted'
  | 'ideas.promoteWizardStep1'
  | 'ideas.promoteWizardStep2'
  | 'ideas.promoteWizardStep3'
  | 'ideas.promoteSelectArtifacts'
  | 'ideas.promoteSelectArtifactsDesc'
  | 'ideas.promoteIdeaArtifacts'
  | 'ideas.promoteAgentResults'
  | 'ideas.promoteComments'
  | 'ideas.promoteSelectAll'
  | 'ideas.promoteDeselectAll'
  | 'ideas.promoteNoSources'
  | 'ideas.promoteConfirmSummary'
  | 'ideas.promoteArtifactCount'
  | 'ideas.promoteNext'
  | 'ideas.promoteBack'
  | 'ideas.promoteToArtifact'
  | 'validation.title'
  | 'validation.start'
  | 'validation.starting'
  | 'validation.noRun'
  | 'validation.noRunDesc'
  | 'validation.status.pending'
  | 'validation.status.running'
  | 'validation.status.paused'
  | 'validation.status.completed'
  | 'validation.status.failed'
  | 'validation.status.awaiting_human'
  | 'validation.status.needs_human_decision'
  | 'validation.status.reviewing'
  | 'validation.status.accepted'
  | 'validation.status.rejected'
  | 'validation.status.escalated'
  | 'validation.status.skipped'
  | 'validation.approve'
  | 'validation.skip'
  | 'validation.retry'
  | 'validation.regenerate'
  | 'validation.regenerating'
  | 'validation.goNoGo'
  | 'validation.go'
  | 'validation.noGo'
  | 'validation.decisionNote'
  | 'validation.decisionNotePlaceholder'
  | 'validation.summary'
  | 'validation.critic'
  | 'validation.score'
  | 'validation.attempt'
  | 'validation.verdict.ACCEPT'
  | 'validation.verdict.REVISE'
  | 'validation.verdict.REJECT'
  | 'validation.escalated'
  | 'validation.paused'
  | 'validation.pausedActionTitle'
  | 'validation.pausedActionDesc'
  | 'validation.stepNeedsAction'
  | 'validation.latestIssues'
  | 'validation.noIssues'
  | 'validation.retryFeedbackLabel'
  | 'validation.retryFeedbackPlaceholder'
  | 'validation.retrySend'
  | 'validation.retrySending'
  | 'validation.reviewChecklistTitle'
  | 'validation.reviewArtifactTitle'
  | 'validation.reviewArtifactMissing'
  | 'validation.rejectionReasonTitle'
  | 'validation.rejectionReasonFallback'
  | 'validation.restartButton'
  | 'validation.restartStarting'
  | 'validation.restartConfirmTitle'
  | 'validation.restartConfirmDesc'
  | 'validation.restartCommentLabel'
  | 'validation.restartCommentPlaceholder'
  | 'validation.restartConfirmAction'
  | 'validation.stepReportsTitle'
  | 'validation.runHistoryTitle'
  | 'validation.runIdLabel'
  | 'validation.updatedAtLabel'
  | 'validation.moreDetails'
  | 'validation.pipelineSteps'
  | 'validation.summary.accepted'
  | 'validation.summary.revise'
  | 'validation.summary.rejected'
  | 'validation.summary.waiting'
  | 'validation.detail.stepLabel'
  | 'validation.detail.stepTypeHuman'
  | 'validation.detail.stepTypeAgent'
  | 'validation.detail.checklistTitle'
  | 'validation.detail.issuesTitle'
  | 'validation.detail.artifactTitle'
  | 'validation.detail.waitingTitle'
  | 'validation.detail.waitingDesc'
  | 'validation.detail.dependsOn'
  | 'validation.detail.runningTitle'
  | 'validation.detail.runningDesc'
  | 'validation.detail.reviseDesc'
  | 'validation.detail.escalatedDesc'
  | 'validation.detail.acceptedDesc'
  | 'validation.detail.artifactExpand'
  | 'validation.detail.artifactCollapse'
  | 'validation.detail.artifactHint'
  | 'validation.reason.technicalErrorTitle'
  | 'validation.reason.technicalErrorHint'
  | 'validation.reason.qualityRejectTitle'
  | 'validation.reason.qualityRejectHint'
  | 'validation.issue.critical'
  | 'validation.issue.major'
  | 'validation.issue.minor'
  | 'validation.issue.suggestion'
  | 'validation.context.title'
  | 'validation.context.subtitle'
  | 'validation.context.commentTitle'
  | 'validation.context.blocksTitle'
  | 'validation.context.addBlock'
  | 'validation.context.blocksEmpty'
  | 'validation.context.blockCriterion'
  | 'validation.context.blockFact'
  | 'validation.context.blockSource'
  | 'validation.context.removeBlock'
  | 'validation.context.placeholder'
  | 'validation.context.hint'
  | 'validation.context.allFields'
  | 'projectArtifacts.title'
  | 'projectArtifacts.empty'
  | 'projectArtifacts.new'
  | 'projectArtifacts.sourceIdeaArtifact'
  | 'projectArtifacts.sourceIdeaComment'
  | 'projectArtifacts.sourceAgentResult'
  | 'projectArtifacts.sourceManual'
  | 'projectArtifacts.sourceTaskResult'
  | 'projectArtifacts.deleteConfirm'
  | 'sidebar.artifacts'
  | 'sidebar.agents'
  | 'agents.title'
  | 'agents.tabBuiltin'
  | 'agents.tabGithub'
  | 'agents.tabAcp'
  | 'agents.systemPrompt'
  | 'agents.systemPromptPlaceholder'
  | 'agents.provider'
  | 'agents.model'
  | 'agents.providerAnthropic'
  | 'agents.providerGoogle'
  | 'agents.functions'
  | 'agents.enabled'
  | 'agents.addGithub'
  | 'agents.repoUrl'
  | 'agents.branch'
  | 'agents.path'
  | 'agents.addAcp'
  | 'agents.acpEndpoint'
  | 'agents.acpAgentName'
  | 'agents.acpToken'
  | 'agents.testConnection'
  | 'agents.testing'
  | 'agents.connected'
  | 'agents.connectionError'
  | 'agents.save'
  | 'agents.saving'
  | 'agents.delete'
  | 'agents.confirmDelete'
  | 'agents.noConfigs'
  | 'agents.func.listProjects'
  | 'agents.func.listIdeaTasks'
  | 'agents.func.listIdeaArtifacts'
  | 'agents.func.createIdeaArtifact'
  | 'agents.func.addIdeaComment'
  | 'agents.agentName'
  | 'agents.agentNamePlaceholder'
  | 'agents.builtinDesc'
  | 'agents.githubDesc'
  | 'agents.acpDesc'
  | 'agents.addBuiltin'
  | 'agents.selectSkill'
  | 'agents.initAllBuiltin'
  | 'agents.claudeTools'
  | 'agents.claudeToolsNote'
  | 'agents.googleTools'
  | 'agents.googleToolsNote'
  | 'agents.claudeTool.bash'
  | 'agents.claudeTool.textEditor'
  | 'agents.claudeTool.computerUse'
  | 'agents.claudeTool.codeExecution'
  | 'agents.claudeTool.webSearch'
  | 'agents.claudeTool.webFetch'
  | 'agents.googleTool.googleSearch'
  | 'sidebar.skillLibrary'
  | 'skills.library'
  | 'skills.libraryDesc'
  | 'skills.search'
  | 'skills.allCategories'
  | 'skills.core'
  | 'skills.marketing'
  | 'skills.noResults'
  | 'skills.category.core'
  | 'skills.category.cro'
  | 'skills.category.content'
  | 'skills.category.seo'
  | 'skills.category.paid'
  | 'skills.category.measurement'
  | 'skills.category.retention'
  | 'skills.category.growth'
  | 'skills.category.strategy'
  | 'skills.category.sales'
  | 'tasks.executorHuman'
  | 'tasks.executorAgent'
  | 'tasks.agentSkill'
  | 'tasks.selectSkill'
  | 'tasks.agentRunning'
  | 'tasks.agentResult'
  | 'tasks.agentRerun'
  | 'tasks.agentLaunch'
  | 'tasks.agentFailed'
  | 'tasks.agentDone'
  | 'tasks.agentNoKey'
  | 'tasks.agentSelectCategory'
  | 'tasks.askAgent'
  | 'tasks.agentThinking'
  | 'tasks.agentAssistant'
  | 'tasks.executorType'
  | 'tasks.delegateToAgent'
  | 'tasks.agentBusy';

export const messages: Record<Locale, Record<MessageKey, string>> = {
  ru: {
    'meta.description': 'Минималистичная система управления проектами',
    'common.user': 'Пользователь',
    'common.loading': 'Загрузка...',
    'common.error': 'Произошла ошибка, попробуйте ещё раз',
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
    'sidebar.roadmap': 'Роудмап',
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
    'sidebar.ideas': 'Идеи',
    'ideas.title': 'Идеи',
    'ideas.newIdea': 'Новая идея',
    'ideas.statusDraft': 'Черновик',
    'ideas.statusEvaluating': 'Оценка',
    'ideas.statusResearching': 'Исследование',
    'ideas.statusDecided': 'Решено',
    'ideas.statusPromoted': 'В проекте',
    'ideas.statusRejected': 'Отклонено',
    'ideas.statusPaused': 'На паузе',
    'ideas.goal': 'Цель',
    'ideas.goalPlaceholder': 'Опишите цель идеи...',
    'ideas.promote': 'Превратить в проект',
    'ideas.reject': 'Отклонить',
    'ideas.pause': 'На паузу',
    'ideas.decisionNote': 'Обоснование',
    'ideas.decisionNotePlaceholder': 'Опишите обоснование решения...',
    'ideas.promoteConfirm': 'Подтвердить создание проекта',
    'ideas.tasks': 'Задачи',
    'ideas.artifacts': 'Артефакты',
    'ideas.comments': 'Комментарии',
    'ideas.tabOverview': 'Обзор',
    'ideas.tabValidation': 'Валидация',
    'ideas.newTask': 'Новая задача',
    'ideas.newArtifact': 'Новый артефакт',
    'ideas.executorHuman': 'Человек',
    'ideas.executorAgent': 'Агент',
    'ideas.artifactResearch': 'Исследование',
    'ideas.artifactDocument': 'Документ',
    'ideas.artifactAnalysis': 'Анализ',
    'ideas.artifactBrief': 'Бриф',
    'ideas.artifactOther': 'Другое',
    'ideas.promotedToProject': 'Перешла в проект',
    'ideas.noIdeas': 'Идей пока нет',
    'ideas.passport': 'Паспорт идеи',
    'ideas.description': 'Описание',
    'ideas.priority': 'Приоритет',
    'ideas.status': 'Статус',
    'ideas.author': 'Автор',
    'ideas.projectName': 'Название проекта',
    'ideas.projectPrefix': 'Префикс проекта',
    'ideas.delete': 'Удалить',
    'ideas.deleteConfirm': 'Вы уверены, что хотите удалить эту идею?',
    'ideas.save': 'Сохранить',
    'ideas.send': 'Отправить',
    'ideas.taskStatusTodo': 'К выполнению',
    'ideas.taskStatusInProgress': 'В работе',
    'ideas.taskStatusReview': 'На проверке',
    'ideas.taskStatusDone': 'Готово',
    'ideas.agentSkill': 'Навык агента',
    'ideas.agentSkillBrainstorm': 'Мозговой штурм',
    'ideas.agentSkillPlan': 'Планирование',
    'ideas.agentSkillExecute': 'Исполнение',
    'ideas.agentSkillRevise': 'Доработка',
    'ideas.agentStatusIdle': 'Ожидание',
    'ideas.agentStatusQueued': 'В очереди',
    'ideas.agentStatusRunning': 'Выполняется',
    'ideas.agentStatusDone': 'Завершено',
    'ideas.agentStatusFailed': 'Ошибка',
    'ideas.agentRerun': 'Перезапустить',
    'ideas.agentResult': 'Результат агента',
    'ideas.agentActions': 'Агенты',
    'ideas.agentRunBrainstorm': 'Мозговой штурм',
    'ideas.agentRunPlan': 'Составить план',
    'ideas.agentRunExecute': 'Анализ исполнения',
    'ideas.agentBrainstormDesc': 'Собрать контекст, ключевые вопросы и следующие шаги',
    'ideas.agentPlanDesc': 'Создать поэтапный план с оценкой рисков',
    'ideas.agentExecuteDesc': 'Обзор задач, артефактов и рекомендации',
    'ideas.agentRunning': 'Агент работает...',
    'ideas.agentProducedBy': 'Агент',
    'ideas.agentNoResult': 'Агент ещё не завершил работу',
    'ideas.artifactEditing': 'Редактирование',
    'ideas.artifactDeleteConfirm': 'Удалить этот артефакт?',
    'ideas.artifactContent': 'Содержание',
    'ideas.artifactType': 'Тип',
    'ideas.agentPrompt': 'Инструкция агенту',
    'ideas.agentPromptPlaceholder': 'Опишите, на что агент должен обратить внимание, какие аспекты проработать...',
    'ideas.agentPromptHint': 'Агент использует описание идеи, цель и существующие артефакты как контекст. Здесь укажите дополнительные указания.',
    'ideas.agentLaunch': 'Запустить',
    'ideas.agentUserInstruction': 'Инструкция пользователя',
    'ideas.sendToAgent': 'Отправить агенту',
    'ideas.agentRevising': 'Агент дорабатывает...',
    'ideas.revisionFeedback': 'Что доработать?',
    'ideas.revisionStarted': 'Доработка запущена',
    'ideas.promoteWizardStep1': 'Настройка проекта',
    'ideas.promoteWizardStep2': 'Выбор артефактов',
    'ideas.promoteWizardStep3': 'Подтверждение',
    'ideas.promoteSelectArtifacts': 'Выберите материалы для переноса в проект',
    'ideas.promoteSelectArtifactsDesc': 'Отмеченные элементы станут артефактами проекта — контекстом для участников и агентов.',
    'ideas.promoteIdeaArtifacts': 'Артефакты идеи',
    'ideas.promoteAgentResults': 'Результаты агентов',
    'ideas.promoteComments': 'Комментарии',
    'ideas.promoteSelectAll': 'Выбрать все',
    'ideas.promoteDeselectAll': 'Снять все',
    'ideas.promoteNoSources': 'Нет доступных материалов для переноса',
    'ideas.promoteConfirmSummary': 'Будет создан проект с {count} артефактами',
    'ideas.promoteArtifactCount': '{count} артефактов выбрано',
    'ideas.promoteNext': 'Далее',
    'ideas.promoteBack': 'Назад',
    'ideas.promoteToArtifact': 'В артефакт',
    'validation.title': 'Валидация гипотезы',
    'validation.start': 'Запустить валидацию',
    'validation.starting': 'Запуск...',
    'validation.noRun': 'Валидация не запущена',
    'validation.noRunDesc': 'Запустите автоматическую проверку гипотезы по 6 критериям',
    'validation.status.pending': 'Ожидает',
    'validation.status.running': 'Выполняется',
    'validation.status.paused': 'На паузе',
    'validation.status.completed': 'Завершено',
    'validation.status.failed': 'Ошибка',
    'validation.status.awaiting_human': 'Ожидает проверки',
    'validation.status.needs_human_decision': 'Нужно решение',
    'validation.status.reviewing': 'Критик проверяет',
    'validation.status.accepted': 'Принят',
    'validation.status.rejected': 'Отклонён',
    'validation.status.escalated': 'Эскалация',
    'validation.status.skipped': 'Пропущен',
    'validation.approve': 'Подтвердить',
    'validation.skip': 'Пропустить',
    'validation.retry': 'Повторить',
    'validation.regenerate': 'Перегенерировать шаг',
    'validation.regenerating': 'Перегенерация...',
    'validation.goNoGo': 'Принять решение',
    'validation.go': 'Go — запускаем',
    'validation.noGo': 'No-Go — не запускаем',
    'validation.decisionNote': 'Комментарий к решению',
    'validation.decisionNotePlaceholder': 'Почему вы приняли это решение...',
    'validation.summary': 'Executive Summary',
    'validation.critic': 'Оценка критика',
    'validation.score': 'Оценка',
    'validation.attempt': 'Попытка',
    'validation.verdict.ACCEPT': 'Принят',
    'validation.verdict.REVISE': 'На доработку',
    'validation.verdict.REJECT': 'Отклонён',
    'validation.escalated': 'Шаг требует внимания — найдены критические проблемы',
    'validation.paused': 'Пайплайн на паузе — есть отклонённые шаги',
    'validation.pausedActionTitle': 'Пайплайн на паузе: требуется ваше действие',
    'validation.pausedActionDesc': 'Проверьте проблемы, добавьте комментарий для агента и отправьте шаг на доработку.',
    'validation.stepNeedsAction': 'Требует доработки',
    'validation.latestIssues': 'Последние замечания критика',
    'validation.noIssues': 'Подробные замечания отсутствуют',
    'validation.retryFeedbackLabel': 'Комментарий для доработки',
    'validation.retryFeedbackPlaceholder': 'Что нужно исправить в следующей попытке...',
    'validation.retrySend': 'Отправить на доработку',
    'validation.retrySending': 'Отправка...',
    'validation.reviewChecklistTitle': 'Что проверить перед подтверждением',
    'validation.reviewArtifactTitle': 'Артефакт для проверки',
    'validation.reviewArtifactMissing': 'Артефакт ещё не найден. Обновите страницу или подождите.',
    'validation.rejectionReasonTitle': 'Причина отклонения',
    'validation.rejectionReasonFallback': 'Критик отклонил шаг без детального списка причин.',
    'validation.restartButton': 'Начать сначала',
    'validation.restartStarting': 'Перезапуск...',
    'validation.restartConfirmTitle': 'Полный перезапуск валидации',
    'validation.restartConfirmDesc':
      'Будет создан новый запуск. История предыдущих запусков сохранится.',
    'validation.restartCommentLabel': 'Что изменилось в контексте (опционально)',
    'validation.restartCommentPlaceholder':
      'Опишите, что обновилось и на что агентам нужно обратить внимание...',
    'validation.restartConfirmAction': 'Подтвердить перезапуск',
    'validation.stepReportsTitle': 'Отчёт по шагам',
    'validation.runHistoryTitle': 'История запусков',
    'validation.runIdLabel': 'Запуск',
    'validation.updatedAtLabel': 'Обновлён',
    'validation.moreDetails': 'Дополнительные детали',
    'validation.pipelineSteps': 'Шаги пайплайна',
    'validation.summary.accepted': 'принято',
    'validation.summary.revise': 'проверка',
    'validation.summary.rejected': 'ошибка',
    'validation.summary.waiting': 'ожидает',
    'validation.detail.stepLabel': 'Шаг',
    'validation.detail.stepTypeHuman': 'Человек + агент',
    'validation.detail.stepTypeAgent': 'Агентская задача',
    'validation.detail.checklistTitle': 'Чеклист критериев',
    'validation.detail.issuesTitle': 'Проблемы критика',
    'validation.detail.artifactTitle': 'Текущий артефакт',
    'validation.detail.waitingTitle': 'Ожидает предыдущие шаги',
    'validation.detail.waitingDesc': 'Этот шаг запустится автоматически после выполнения зависимостей.',
    'validation.detail.dependsOn': 'Зависит от шага',
    'validation.detail.runningTitle': 'Шаг выполняется',
    'validation.detail.runningDesc': 'Агент собирает данные и отправит результат на проверку критику.',
    'validation.detail.reviseDesc': 'Критику нужна доработка: добавьте контекст и отправьте шаг на retry.',
    'validation.detail.escalatedDesc': 'Обнаружена критическая проблема. Добавьте контекст или примите ручное решение.',
    'validation.detail.acceptedDesc': 'Шаг прошёл проверку и готов для следующей стадии пайплайна.',
    'validation.detail.artifactExpand': 'Развернуть текст',
    'validation.detail.artifactCollapse': 'Свернуть текст',
    'validation.detail.artifactHint': 'Полный текст артефакта, удобный для чтения и проверки',
    'validation.reason.technicalErrorTitle': 'Остановка из-за технической ошибки',
    'validation.reason.technicalErrorHint':
      'Шаг не прошел до критика: проверьте доступность инструментов/API и перезапустите.',
    'validation.reason.qualityRejectTitle': 'Остановка из-за недостаточности контекста',
    'validation.reason.qualityRejectHint':
      'Критик отклонил результат по чеклисту: добавьте доказательные факты и источники.',
    'validation.issue.critical': 'critical',
    'validation.issue.major': 'major',
    'validation.issue.minor': 'minor',
    'validation.issue.suggestion': 'Рекомендация агенту',
    'validation.context.title': 'Контекст для retry',
    'validation.context.subtitle': 'Добавьте данные, которые агент не может надёжно получить из открытых источников.',
    'validation.context.commentTitle': 'Комментарии и уточнения',
    'validation.context.blocksTitle': 'Структурированный retry (критерий -> факт -> источник)',
    'validation.context.addBlock': 'Добавить блок',
    'validation.context.blocksEmpty': 'Добавьте хотя бы один блок для точной доработки.',
    'validation.context.blockCriterion': 'Критерий (например: segment_sizes)',
    'validation.context.blockFact': 'Факт/данные',
    'validation.context.blockSource': 'Источник (URL, отчет, интервью)',
    'validation.context.removeBlock': 'Удалить блок',
    'validation.context.placeholder': 'Опишите конкретные факты, уточнения по рынку, источники или ограничения...',
    'validation.context.hint': 'Будет передано как human_context. focus_only:',
    'validation.context.allFields': 'все поля шага',
    'projectArtifacts.title': 'Артефакты проекта',
    'projectArtifacts.empty': 'Нет артефактов',
    'projectArtifacts.new': 'Новый артефакт',
    'projectArtifacts.sourceIdeaArtifact': 'Из идеи',
    'projectArtifacts.sourceIdeaComment': 'Из комментария',
    'projectArtifacts.sourceAgentResult': 'Результат агента',
    'projectArtifacts.sourceManual': 'Вручную',
    'projectArtifacts.sourceTaskResult': 'Из задачи',
    'projectArtifacts.deleteConfirm': 'Удалить этот артефакт?',
    'sidebar.artifacts': 'Артефакты',
    'sidebar.agents': 'Агенты',
    'agents.title': 'Настройки агентов',
    'agents.tabBuiltin': 'Мои агенты',
    'agents.tabGithub': 'GitHub',
    'agents.tabAcp': 'Внешние ACP',
    'agents.systemPrompt': 'Системный промт',
    'agents.systemPromptPlaceholder': 'Опишите как агент должен себя вести...',
    'agents.provider': 'Провайдер LLM',
    'agents.model': 'Модель',
    'agents.providerAnthropic': 'Anthropic (Claude)',
    'agents.providerGoogle': 'Google (Gemini)',
    'agents.functions': 'Функции',
    'agents.enabled': 'Включен',
    'agents.addGithub': 'Добавить из GitHub',
    'agents.repoUrl': 'Репозиторий',
    'agents.branch': 'Ветка',
    'agents.path': 'Путь к файлу',
    'agents.addAcp': 'Добавить ACP-агента',
    'agents.acpEndpoint': 'ACP Endpoint URL',
    'agents.acpAgentName': 'Имя агента',
    'agents.acpToken': 'Bearer Token',
    'agents.testConnection': 'Проверить подключение',
    'agents.testing': 'Проверка...',
    'agents.connected': 'Подключен',
    'agents.connectionError': 'Ошибка подключения',
    'agents.save': 'Сохранить',
    'agents.saving': 'Сохранение...',
    'agents.delete': 'Удалить',
    'agents.confirmDelete': 'Вы уверены, что хотите удалить этого агента?',
    'agents.noConfigs': 'Нет настроенных агентов',
    'agents.func.listProjects': 'Просматривать проекты',
    'agents.func.listIdeaTasks': 'Просматривать задачи',
    'agents.func.listIdeaArtifacts': 'Просматривать артефакты',
    'agents.func.createIdeaArtifact': 'Создавать артефакты',
    'agents.func.addIdeaComment': 'Оставлять комментарии',
    'agents.agentName': 'Название',
    'agents.agentNamePlaceholder': 'Мой агент',
    'agents.addBuiltin': 'Добавить агента',
    'agents.selectSkill': 'Выберите навык',
    'agents.initAllBuiltin': 'Создать все',
    'agents.claudeTools': 'Инструменты Claude API',
    'agents.claudeToolsNote': 'Требуется ANTHROPIC_API_KEY. Агент будет использовать Claude для выполнения задач.',
    'agents.googleTools': 'Инструменты Gemini',
    'agents.googleToolsNote': 'Требуется GEMINI_API_KEY. Сейчас доступен только Google Search grounding.',
    'agents.claudeTool.bash': 'Bash (выполнение команд)',
    'agents.claudeTool.textEditor': 'Текстовый редактор (просмотр и редактирование файлов)',
    'agents.claudeTool.computerUse': 'Управление компьютером (скриншоты, мышь, клавиатура)',
    'agents.claudeTool.codeExecution': 'Выполнение кода (песочница)',
    'agents.claudeTool.webSearch': 'Поиск в интернете',
    'agents.claudeTool.webFetch': 'Загрузка веб-страниц',
    'agents.googleTool.googleSearch': 'Google Search grounding',
    'agents.builtinDesc': 'Настройте встроенных агентов: системный промт и доступные функции',
    'agents.githubDesc': 'Подключите агентов из GitHub-репозиториев',
    'agents.acpDesc': 'Подключите внешних ACP-совместимых агентов и сервисов',
    'sidebar.skillLibrary': 'Библиотека скиллов',
    'skills.library': 'Библиотека скиллов',
    'skills.libraryDesc': 'Доступные агенты и их возможности',
    'skills.search': 'Поиск по навыкам...',
    'skills.allCategories': 'Все категории',
    'skills.core': 'Управление',
    'skills.marketing': 'Маркетинг',
    'skills.noResults': 'Навыки не найдены',
    'skills.category.core': 'Управление проектами',
    'skills.category.cro': 'Оптимизация конверсий',
    'skills.category.content': 'Контент и копирайтинг',
    'skills.category.seo': 'SEO и обнаружение',
    'skills.category.paid': 'Платная реклама',
    'skills.category.measurement': 'Аналитика и тестирование',
    'skills.category.retention': 'Удержание',
    'skills.category.growth': 'Рост',
    'skills.category.strategy': 'Стратегия и монетизация',
    'skills.category.sales': 'Продажи и RevOps',
    'tasks.executorHuman': 'Человек',
    'tasks.executorAgent': 'Агент',
    'tasks.agentSkill': 'Навык агента',
    'tasks.selectSkill': 'Выберите навык',
    'tasks.agentRunning': 'Агент работает...',
    'tasks.agentResult': 'Результат',
    'tasks.agentRerun': 'Перезапустить',
    'tasks.agentLaunch': 'Запустить',
    'tasks.agentFailed': 'Ошибка',
    'tasks.agentDone': 'Готово',
    'tasks.agentNoKey':
      'Требуется хотя бы один ключ: ANTHROPIC_API_KEY, GEMINI_API_KEY, REPLICATE_API_TOKEN или GROQ_API_KEY',
    'tasks.agentSelectCategory': 'Выберите категорию',
    'tasks.askAgent': 'Спросить агента',
    'tasks.agentThinking': 'Агент думает...',
    'tasks.agentAssistant': 'AI-ассистент',
    'tasks.executorType': 'Тип исполнителя',
    'tasks.delegateToAgent': 'Делегировать агенту',
    'tasks.agentBusy': 'Агент уже обрабатывает запрос',
  },
  en: {
    'meta.description': 'Minimalist project management system',
    'common.user': 'User',
    'common.loading': 'Loading...',
    'common.error': 'Something went wrong, please try again',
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
    'sidebar.roadmap': 'Roadmap',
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
    'sidebar.ideas': 'Ideas',
    'ideas.title': 'Ideas',
    'ideas.newIdea': 'New idea',
    'ideas.statusDraft': 'Draft',
    'ideas.statusEvaluating': 'Evaluation',
    'ideas.statusResearching': 'Research',
    'ideas.statusDecided': 'Decided',
    'ideas.statusPromoted': 'Promoted',
    'ideas.statusRejected': 'Rejected',
    'ideas.statusPaused': 'Paused',
    'ideas.goal': 'Goal',
    'ideas.goalPlaceholder': 'Describe the goal of the idea...',
    'ideas.promote': 'Promote to project',
    'ideas.reject': 'Reject',
    'ideas.pause': 'Pause',
    'ideas.decisionNote': 'Decision note',
    'ideas.decisionNotePlaceholder': 'Describe the reasoning behind the decision...',
    'ideas.promoteConfirm': 'Confirm project creation',
    'ideas.tasks': 'Tasks',
    'ideas.artifacts': 'Artifacts',
    'ideas.comments': 'Comments',
    'ideas.tabOverview': 'Overview',
    'ideas.tabValidation': 'Validation',
    'ideas.newTask': 'New task',
    'ideas.newArtifact': 'New artifact',
    'ideas.executorHuman': 'Human',
    'ideas.executorAgent': 'Agent',
    'ideas.artifactResearch': 'Research',
    'ideas.artifactDocument': 'Document',
    'ideas.artifactAnalysis': 'Analysis',
    'ideas.artifactBrief': 'Brief',
    'ideas.artifactOther': 'Other',
    'ideas.promotedToProject': 'Promoted to project',
    'ideas.noIdeas': 'No ideas yet',
    'ideas.passport': 'Idea passport',
    'ideas.description': 'Description',
    'ideas.priority': 'Priority',
    'ideas.status': 'Status',
    'ideas.author': 'Author',
    'ideas.projectName': 'Project name',
    'ideas.projectPrefix': 'Project prefix',
    'ideas.delete': 'Delete',
    'ideas.deleteConfirm': 'Are you sure you want to delete this idea?',
    'ideas.save': 'Save',
    'ideas.send': 'Send',
    'ideas.taskStatusTodo': 'To do',
    'ideas.taskStatusInProgress': 'In progress',
    'ideas.taskStatusReview': 'In review',
    'ideas.taskStatusDone': 'Done',
    'ideas.agentSkill': 'Agent skill',
    'ideas.agentSkillBrainstorm': 'Brainstorm',
    'ideas.agentSkillPlan': 'Plan',
    'ideas.agentSkillExecute': 'Execute',
    'ideas.agentSkillRevise': 'Revision',
    'ideas.agentStatusIdle': 'Idle',
    'ideas.agentStatusQueued': 'Queued',
    'ideas.agentStatusRunning': 'Running',
    'ideas.agentStatusDone': 'Done',
    'ideas.agentStatusFailed': 'Failed',
    'ideas.agentRerun': 'Re-run',
    'ideas.agentResult': 'Agent result',
    'ideas.agentActions': 'Agents',
    'ideas.agentRunBrainstorm': 'Brainstorm',
    'ideas.agentRunPlan': 'Create plan',
    'ideas.agentRunExecute': 'Execution analysis',
    'ideas.agentBrainstormDesc': 'Gather context, key questions and next steps',
    'ideas.agentPlanDesc': 'Create a phased plan with risk assessment',
    'ideas.agentExecuteDesc': 'Review tasks, artifacts and recommendations',
    'ideas.agentRunning': 'Agent is working...',
    'ideas.agentProducedBy': 'Agent',
    'ideas.agentNoResult': 'Agent has not finished yet',
    'ideas.artifactEditing': 'Editing',
    'ideas.artifactDeleteConfirm': 'Delete this artifact?',
    'ideas.artifactContent': 'Content',
    'ideas.artifactType': 'Type',
    'ideas.agentPrompt': 'Agent instructions',
    'ideas.agentPromptPlaceholder': 'Describe what the agent should focus on, which aspects to explore...',
    'ideas.agentPromptHint': 'The agent uses the idea description, goal and existing artifacts as context. Add specific instructions here.',
    'ideas.agentLaunch': 'Launch',
    'ideas.agentUserInstruction': 'User instruction',
    'ideas.sendToAgent': 'Send to Agent',
    'ideas.agentRevising': 'Agent is revising...',
    'ideas.revisionFeedback': 'What should be revised?',
    'ideas.revisionStarted': 'Revision started',
    'ideas.promoteWizardStep1': 'Project setup',
    'ideas.promoteWizardStep2': 'Select artifacts',
    'ideas.promoteWizardStep3': 'Confirmation',
    'ideas.promoteSelectArtifacts': 'Select materials to transfer to the project',
    'ideas.promoteSelectArtifactsDesc': 'Selected items will become project artifacts — context for participants and agents.',
    'ideas.promoteIdeaArtifacts': 'Idea artifacts',
    'ideas.promoteAgentResults': 'Agent results',
    'ideas.promoteComments': 'Comments',
    'ideas.promoteSelectAll': 'Select all',
    'ideas.promoteDeselectAll': 'Deselect all',
    'ideas.promoteNoSources': 'No materials available for transfer',
    'ideas.promoteConfirmSummary': 'A project will be created with {count} artifacts',
    'ideas.promoteArtifactCount': '{count} artifacts selected',
    'ideas.promoteNext': 'Next',
    'ideas.promoteBack': 'Back',
    'ideas.promoteToArtifact': 'To artifact',
    'validation.title': 'Hypothesis validation',
    'validation.start': 'Start validation',
    'validation.starting': 'Starting...',
    'validation.noRun': 'No validation run',
    'validation.noRunDesc': 'Run an automated hypothesis check across 6 criteria',
    'validation.status.pending': 'Pending',
    'validation.status.running': 'Running',
    'validation.status.paused': 'Paused',
    'validation.status.completed': 'Completed',
    'validation.status.failed': 'Failed',
    'validation.status.awaiting_human': 'Awaiting review',
    'validation.status.needs_human_decision': 'Decision needed',
    'validation.status.reviewing': 'Critic reviewing',
    'validation.status.accepted': 'Accepted',
    'validation.status.rejected': 'Rejected',
    'validation.status.escalated': 'Escalated',
    'validation.status.skipped': 'Skipped',
    'validation.approve': 'Approve',
    'validation.skip': 'Skip',
    'validation.retry': 'Retry',
    'validation.regenerate': 'Regenerate step',
    'validation.regenerating': 'Regenerating...',
    'validation.goNoGo': 'Make decision',
    'validation.go': 'Go — proceed',
    'validation.noGo': 'No-Go — stop',
    'validation.decisionNote': 'Decision note',
    'validation.decisionNotePlaceholder': 'Why did you make this decision...',
    'validation.summary': 'Executive Summary',
    'validation.critic': 'Critic review',
    'validation.score': 'Score',
    'validation.attempt': 'Attempt',
    'validation.verdict.ACCEPT': 'Accepted',
    'validation.verdict.REVISE': 'Needs revision',
    'validation.verdict.REJECT': 'Rejected',
    'validation.escalated': 'Step requires attention — critical issues found',
    'validation.paused': 'Pipeline paused — rejected steps need attention',
    'validation.pausedActionTitle': 'Pipeline paused: your action is required',
    'validation.pausedActionDesc': 'Review the issues, add feedback for the agent, and send the step for rework.',
    'validation.stepNeedsAction': 'Needs rework',
    'validation.latestIssues': 'Latest critic issues',
    'validation.noIssues': 'No detailed issues provided',
    'validation.retryFeedbackLabel': 'Rework feedback',
    'validation.retryFeedbackPlaceholder': 'What should be fixed in the next attempt...',
    'validation.retrySend': 'Send for rework',
    'validation.retrySending': 'Sending...',
    'validation.reviewChecklistTitle': 'What to verify before approval',
    'validation.reviewArtifactTitle': 'Artifact to review',
    'validation.reviewArtifactMissing': 'Artifact not found yet. Refresh or wait a bit.',
    'validation.rejectionReasonTitle': 'Rejection reason',
    'validation.rejectionReasonFallback': 'The critic rejected this step without detailed reasons.',
    'validation.restartButton': 'Start over',
    'validation.restartStarting': 'Restarting...',
    'validation.restartConfirmTitle': 'Hard restart validation',
    'validation.restartConfirmDesc':
      'A new run will be created. Previous runs and artifacts stay in history.',
    'validation.restartCommentLabel': 'What changed in context (optional)',
    'validation.restartCommentPlaceholder':
      'Describe what has changed and what agents should focus on...',
    'validation.restartConfirmAction': 'Confirm restart',
    'validation.stepReportsTitle': 'Step reports',
    'validation.runHistoryTitle': 'Run history',
    'validation.runIdLabel': 'Run',
    'validation.updatedAtLabel': 'Updated',
    'validation.moreDetails': 'Additional details',
    'validation.pipelineSteps': 'Pipeline steps',
    'validation.summary.accepted': 'accepted',
    'validation.summary.revise': 'review',
    'validation.summary.rejected': 'failed',
    'validation.summary.waiting': 'waiting',
    'validation.detail.stepLabel': 'Step',
    'validation.detail.stepTypeHuman': 'Human + agent',
    'validation.detail.stepTypeAgent': 'Agent-only task',
    'validation.detail.checklistTitle': 'Checklist criteria',
    'validation.detail.issuesTitle': 'Critic issues',
    'validation.detail.artifactTitle': 'Current artifact',
    'validation.detail.waitingTitle': 'Waiting for dependencies',
    'validation.detail.waitingDesc': 'This step will start automatically after dependent steps are completed.',
    'validation.detail.dependsOn': 'Depends on step',
    'validation.detail.runningTitle': 'Step is in progress',
    'validation.detail.runningDesc': 'The agent is collecting evidence and will send the result to the critic.',
    'validation.detail.reviseDesc': 'The critic requested revision. Add context and retry the step.',
    'validation.detail.escalatedDesc': 'A critical issue was found. Add context or decide manually.',
    'validation.detail.acceptedDesc': 'This step passed validation and is ready for downstream steps.',
    'validation.detail.artifactExpand': 'Expand text',
    'validation.detail.artifactCollapse': 'Collapse text',
    'validation.detail.artifactHint': 'Full artifact text for comfortable reading and review',
    'validation.reason.technicalErrorTitle': 'Stopped due to technical error',
    'validation.reason.technicalErrorHint':
      'Step failed before critic review. Check tool/API availability and rerun.',
    'validation.reason.qualityRejectTitle': 'Stopped due to insufficient context',
    'validation.reason.qualityRejectHint':
      'Critic rejected the output against checklist. Add evidence-based facts and sources.',
    'validation.issue.critical': 'critical',
    'validation.issue.major': 'major',
    'validation.issue.minor': 'minor',
    'validation.issue.suggestion': 'Agent recommendation',
    'validation.context.title': 'Context for retry',
    'validation.context.subtitle': 'Add facts that the agent cannot reliably infer from public sources.',
    'validation.context.commentTitle': 'Comments and clarifications',
    'validation.context.blocksTitle': 'Structured retry (criterion -> fact -> source)',
    'validation.context.addBlock': 'Add block',
    'validation.context.blocksEmpty': 'Add at least one block for precise rework guidance.',
    'validation.context.blockCriterion': 'Criterion (e.g. segment_sizes)',
    'validation.context.blockFact': 'Fact/data',
    'validation.context.blockSource': 'Source (URL, report, interview)',
    'validation.context.removeBlock': 'Remove block',
    'validation.context.placeholder': 'Describe specific facts, market constraints, insider context, or source guidance...',
    'validation.context.hint': 'Will be passed as human_context. focus_only:',
    'validation.context.allFields': 'all step fields',
    'projectArtifacts.title': 'Project artifacts',
    'projectArtifacts.empty': 'No artifacts',
    'projectArtifacts.new': 'New artifact',
    'projectArtifacts.sourceIdeaArtifact': 'From idea',
    'projectArtifacts.sourceIdeaComment': 'From comment',
    'projectArtifacts.sourceAgentResult': 'Agent result',
    'projectArtifacts.sourceManual': 'Manual',
    'projectArtifacts.sourceTaskResult': 'From task',
    'projectArtifacts.deleteConfirm': 'Delete this artifact?',
    'sidebar.artifacts': 'Artifacts',
    'sidebar.agents': 'Agents',
    'agents.title': 'Agent Settings',
    'agents.tabBuiltin': 'My Agents',
    'agents.tabGithub': 'GitHub',
    'agents.tabAcp': 'External ACP',
    'agents.systemPrompt': 'System prompt',
    'agents.systemPromptPlaceholder': 'Describe how the agent should behave...',
    'agents.provider': 'LLM provider',
    'agents.model': 'Model',
    'agents.providerAnthropic': 'Anthropic (Claude)',
    'agents.providerGoogle': 'Google (Gemini)',
    'agents.functions': 'Functions',
    'agents.enabled': 'Enabled',
    'agents.addGithub': 'Add from GitHub',
    'agents.repoUrl': 'Repository',
    'agents.branch': 'Branch',
    'agents.path': 'File path',
    'agents.addAcp': 'Add ACP agent',
    'agents.acpEndpoint': 'ACP Endpoint URL',
    'agents.acpAgentName': 'Agent name',
    'agents.acpToken': 'Bearer Token',
    'agents.testConnection': 'Test connection',
    'agents.testing': 'Testing...',
    'agents.connected': 'Connected',
    'agents.connectionError': 'Connection error',
    'agents.save': 'Save',
    'agents.saving': 'Saving...',
    'agents.delete': 'Delete',
    'agents.confirmDelete': 'Are you sure you want to delete this agent?',
    'agents.noConfigs': 'No configured agents',
    'agents.func.listProjects': 'View projects',
    'agents.func.listIdeaTasks': 'View tasks',
    'agents.func.listIdeaArtifacts': 'View artifacts',
    'agents.func.createIdeaArtifact': 'Create artifacts',
    'agents.func.addIdeaComment': 'Add comments',
    'agents.agentName': 'Name',
    'agents.agentNamePlaceholder': 'My agent',
    'agents.addBuiltin': 'Add agent',
    'agents.selectSkill': 'Select skill',
    'agents.initAllBuiltin': 'Create all',
    'agents.claudeTools': 'Claude API Tools',
    'agents.claudeToolsNote': 'Requires ANTHROPIC_API_KEY. Agent will use Claude to execute tasks.',
    'agents.googleTools': 'Gemini Tools',
    'agents.googleToolsNote': 'Requires GEMINI_API_KEY. Only Google Search grounding is enabled for now.',
    'agents.claudeTool.bash': 'Bash (shell commands)',
    'agents.claudeTool.textEditor': 'Text editor (view and edit files)',
    'agents.claudeTool.computerUse': 'Computer use (screenshots, mouse, keyboard)',
    'agents.claudeTool.codeExecution': 'Code execution (sandbox)',
    'agents.claudeTool.webSearch': 'Web search',
    'agents.claudeTool.webFetch': 'Web page fetch',
    'agents.googleTool.googleSearch': 'Google Search grounding',
    'agents.builtinDesc': 'Configure built-in agents: system prompt and available functions',
    'agents.githubDesc': 'Connect agents from GitHub repositories',
    'agents.acpDesc': 'Connect external ACP-compatible agents and services',
    'sidebar.skillLibrary': 'Skill Library',
    'skills.library': 'Skill Library',
    'skills.libraryDesc': 'Available agents and their capabilities',
    'skills.search': 'Search skills...',
    'skills.allCategories': 'All categories',
    'skills.core': 'Management',
    'skills.marketing': 'Marketing',
    'skills.noResults': 'No skills found',
    'skills.category.core': 'Project Management',
    'skills.category.cro': 'Conversion Optimization',
    'skills.category.content': 'Content & Copy',
    'skills.category.seo': 'SEO & Discovery',
    'skills.category.paid': 'Paid & Distribution',
    'skills.category.measurement': 'Measurement & Testing',
    'skills.category.retention': 'Retention',
    'skills.category.growth': 'Growth Engineering',
    'skills.category.strategy': 'Strategy & Monetization',
    'skills.category.sales': 'Sales & RevOps',
    'tasks.executorHuman': 'Human',
    'tasks.executorAgent': 'Agent',
    'tasks.agentSkill': 'Agent skill',
    'tasks.selectSkill': 'Select skill',
    'tasks.agentRunning': 'Agent is working...',
    'tasks.agentResult': 'Result',
    'tasks.agentRerun': 'Re-run',
    'tasks.agentLaunch': 'Launch',
    'tasks.agentFailed': 'Failed',
    'tasks.agentDone': 'Done',
    'tasks.agentNoKey':
      'At least one key is required: ANTHROPIC_API_KEY, GEMINI_API_KEY, REPLICATE_API_TOKEN, or GROQ_API_KEY',
    'tasks.agentSelectCategory': 'Select category',
    'tasks.askAgent': 'Ask Agent',
    'tasks.agentThinking': 'Agent is thinking...',
    'tasks.agentAssistant': 'AI Assistant',
    'tasks.executorType': 'Executor type',
    'tasks.delegateToAgent': 'Delegate to agent',
    'tasks.agentBusy': 'Agent is already processing a request',
  },
};
