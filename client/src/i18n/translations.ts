import type {
  EmergencyCategoryId,
  EmergencySituationId,
} from '@shared/emergency';
import type {
  AccessibilityIssueCategoryId,
  AssistanceNeedId,
  FeatureId,
  JourneyStage,
  PassengerProfileId,
  RecoveryScenario,
  RecoveryStatusLabel,
  SupportedLanguage,
} from '@shared/types';

export interface TranslationDictionary {
  brand: {
    name: string;
    subtitle: string;
    tagline: string;
    phaseBadge: string;
    skipToMain: string;
  };
  languages: Record<SupportedLanguage, string>;
  nav: {
    primarySection: string;
    aiModulesSection: string;
    supportSection: string;
    moreMenu: string;
    closeMenu: string;
    home: string;
    journeyPlanner: string;
    indoorNavigation: string;
    visualNavigator: string;
    announcementInterpreter: string;
    aiAssistant: string;
    journeyRecovery: string;
    smartAssistanceCard: string;
    issueReporting: string;
    preferences: string;
    aboutResponsibleAi: string;
    emergencyAssistance: string;
    emergencyHelpShort: string;
    bottomHome: string;
    bottomPlanner: string;
    bottomVisual: string;
    bottomAudio: string;
    bottomAssistant: string;
    bottomPreferences: string;
  };
  status: {
    ready: string;
    upcoming: string;
    online: string;
    offline: string;
    apiConnected: string;
    apiDisconnected: string;
    geminiReady: string;
    geminiUnconfigured: string;
    transitUnpopulated: string;
    transitLoaded: string;
    checking: string;
  };
  journeyStages: Record<JourneyStage, string>;
  home: {
    heroTitle: string;
    heroDescription: string;
    listenWelcome: string;
    welcomeSpokenText: string;
    languageLabel: string;
    originLabel: string;
    originPlaceholder: string;
    destinationLabel: string;
    destinationPlaceholder: string;
    swapStations: string;
    saveDraftAction: string;
    clearDraftAction: string;
    draftSavedMessage: string;
    plannerNotice: string;
    journeySummaryTitle: string;
    journeySummaryEmpty: string;
    journeySummaryActive: string;
    currentStationLabel: string;
    openPlannerAction: string;
    openRecoveryAction: string;
    primaryActionsTitle: string;
    visualNavTitle: string;
    visualNavDesc: string;
    visualNavCta: string;
    assistantTitle: string;
    assistantDesc: string;
    assistantCta: string;
    preferencesSummaryTitle: string;
    editPreferencesCta: string;
    activeProfileLabel: string;
    activeAccessibilityLabel: string;
    noAccessibilityFlags: string;
    featureAvailabilityTitle: string;
    featureAvailabilityDesc: string;
    connectivityTitle: string;
    networkLabel: string;
    backendHealthLabel: string;
    geminiServiceLabel: string;
    transitDataLabel: string;
    responsibleAiTitle: string;
    responsibleAiSummary: string;
    learnMoreCta: string;
  };
  profiles: Record<
    PassengerProfileId,
    {
      label: string;
      description: string;
    }
  >;
  preferenceFlags: {
    avoidStairs: { label: string; description: string };
    preferStepFree: { label: string; description: string };
    minimizeWalking: { label: string; description: string };
    wheelchairUser: { label: string; description: string };
    extraTransferTime: { label: string; description: string };
    staffAssistanceNeeded: { label: string; description: string };
    simplifiedInstructions: { label: string; description: string };
    largeText: { label: string; description: string };
    highContrast: { label: string; description: string };
    screenReaderFriendly: { label: string; description: string };
    voiceAssistance: { label: string; description: string };
    hearingImpaired: { label: string; description: string };
    visualAlerts: { label: string; description: string };
  };
  preferencesPage: {
    title: string;
    subtitle: string;
    voluntaryNoticeTitle: string;
    voluntaryNoticeBody: string;
    profileSectionTitle: string;
    profileSectionDesc: string;
    applyProfileDefaultsLabel: string;
    accessibilitySectionTitle: string;
    accessibilitySectionDesc: string;
    mobilitySectionTitle: string;
    mobilitySectionDesc: string;
    visualSectionTitle: string;
    visualSectionDesc: string;
    hearingSectionTitle: string;
    hearingSectionDesc: string;
    speechRateTitle: string;
    speechRateDesc: string;
    testVoiceBtn: string;
    speechRates: { slow: string; normal: string; fast: string };
    languageSectionTitle: string;
    languageSectionDesc: string;
    resetButton: string;
    savedBanner: string;
    resetBanner: string;
    lastUpdatedLabel: string;
    neverUpdated: string;
  };
  aiGuidance: {
    observedTitle: string;
    noObservations: string;
    meaningTitle: string;
    nextActionTitle: string;
    noNextActions: string;
    accessibilityTitle: string;
    noAccessibilityNotes: string;
    evidenceTitle: string;
    confirmationTitle: string;
    noUnknowns: string;
    clarificationTitle: string;
    staffConfirmationAlert: string;
    evidenceLabels: {
      VERIFIED: string;
      OBSERVED: string;
      UNCONFIRMED: string;
    };
    sourceRefPrefix: string;
    playVoice: string;
    stopVoice: string;
    voiceUnavailable: string;
    metaModelLabel: string;
    metaLatencyLabel: string;
    metaTokensLabel: string;
    downgradedNote: string;
    traceTitle: string;
    tracePreferencesLabel: string;
    traceToolsLabel: string;
    traceNoTools: string;
    traceUnknownsLabel: string;
  };
  transit: {
    searchPlaceholder: string;
    searchInputPlaceholder: string;
    noStationsMatch: string;
    interchangeBadge: string;
    nonOperationalBadge: string;
    stopsUnit: string;
    interchangeAt: string;
    sameStationBadge: string;
    routeUnavailableTitle: string;
    documentedAccessibilityTitle: string;
    liveConfirmationWarning: string;
    limitationsTitle: string;
    dataSourceLabel: string;
    verifiedOnLabel: string;
    unpopulatedMetricsNote: string;
    skippedNoticePrefix: string;
    showAllStops: string;
    hideAllStops: string;
    getOnLabel: string;
    getOffLabel: string;
    listenRoute: string;
    stopListen: string;
    detailsToggle: string;
    simpleStepsTitle: string;
    accessibilityOverviewTitle: string;
    stepFreeDocumentedBadge: string;
    accessibilityUnavailableBadge: string;
    confirmAtStationBadge: string;
    confirmedFeaturesLabel: string;
    unavailableAndStaffLabel: string;
  };
  journeyPlannerPage: {
    title: string;
    subtitle: string;
    originLabel: string;
    destinationLabel: string;
    swapBtn: string;
    calculateBtn: string;
    calculatingBtn: string;
    startJourneyBtn: string;
    journeyStartedBanner: string;
    currentStationSectionTitle: string;
    currentStationLabel: string;
    manualLocationNotice: string;
    preferenceSummaryTitle: string;
    recoveryLinkCta: string;
    offlineCalculatedNotice: string;
    saveNamedTripBtn: string;
    savedNamedTripBanner: string;
  };
  journeyRecoveryPage: {
    title: string;
    subtitle: string;
    savedJourneyLabel: string;
    scenarioLabel: string;
    scenarios: Record<RecoveryScenario, { label: string; description: string }>;
    currentStationLabel: string;
    destinationLabel: string;
    destinationOptionalLabel: string;
    optionalDetailsTitle: string;
    originalOriginLabel: string;
    lastKnownStationLabel: string;
    currentLineLabel: string;
    unknownLineOption: string;
    travelDirectionLabel: string;
    travelDirectionPlaceholder: string;
    customNoteLabel: string;
    customNotePlaceholder: string;
    calculateRecoveryBtn: string;
    calculatingBtn: string;
    applyRecoveryBtn: string;
    appliedBanner: string;
    aiExplanationTitle: string;
    aiUnavailablePrefix: string;
    noRealTimeTrainNote: string;
    missingCurrentError: string;
    missingDestError: string;
    backendErrorFallback: string;
    offlineCalculatedNotice: string;
    openPlannerFallbackBtn: string;
    statusLabels: Record<RecoveryStatusLabel, string>;
    readAloudBtn: string;
    situationCurrentLabel: string;
    situationDestLabel: string;
    notSetText: string;
    comparisonLabel: string;
    originalWasPrefix: string;
    verifiedFactsTitle: string;
    staffNotesTitle: string;
    changeDestBtn: string;
    recalculateBtn: string;
    returnOriginalBtn: string;
    askAiBtn: string;
    reportProblemBtn: string;
  };
  visualNavigatorPage: {
    headerBadge: string;
    title: string;
    subtitle: string;
    privacyNote: string;
    capturePhotoBtn: string;
    uploadImageBtn: string;
    replaceImageBtn: string;
    removeImageBtn: string;
    supportedFormatsHint: string;
    previewAlt: string;
    compressedInfo: string;
    journeyStageLabel: string;
    currentStationLabel: string;
    currentStationPlaceholder: string;
    questionLabel: string;
    questionPlaceholder: string;
    quickQuestionsLabel: string;
    quickQuestions: string[];
    analyzeBtn: string;
    analyzingBtn: string;
    analyzingDetailStatus: string;
    cancelBtn: string;
    retryBtn: string;
    followUpTitle: string;
    followUpPlaceholder: string;
    followUpBtn: string;
    unconfiguredNotice: string;
    noImageSelectedError: string;
    cancelledMessage: string;
    clientQualityTitle: string;
    clientQualityIssues: {
      very_dark: string;
      low_light: string;
      overexposed: string;
      blurry: string;
      low_detail: string;
    };
    clientQualityTips: string;
    offlineReason: string;
    lastSavedSummaryTitle: string;
    listenExplanationBtn: string;
    listenTranslationBtn: string;
    qualityWarningTitle: string;
    whatISeeTitle: string;
    textDetectedTitle: string;
    detectedLangLabel: string;
    ocrUncertainBadge: string;
    signsIdentifiedTitle: string;
    directionInfoTitle: string;
    arrowCautionNote: string;
    platformInfoTitle: string;
    facilitiesTitle: string;
    facilityStatusLabels: {
      visually_observed: string;
      verified_station_data: string;
      not_confirmed: string;
    };
  };
  assistantPage: {
    badge: string;
    title: string;
    subtitle: string;
    contextBannerTitle: string;
    journeyStageLabel: string;
    currentStationLabel: string;
    currentStationPlaceholder: string;
    attachImageBtn: string;
    attachAudioBtn: string;
    removeAttachmentBtn: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    sendingBtn: string;
    activeStatusMessage: string;
    cancelBtn: string;
    retryBtn: string;
    resetConversationBtn: string;
    emptyStateTitle: string;
    emptyStateBody: string;
    unconfiguredNotice: string;
    youLabel: string;
    assistantLabel: string;
    cancelledMessage: string;
    understoodLabel: string;
    fallbackNotice: string;
    alternativeProviderNotice: string;
    toolsExecutedTitle: string;
    saveTripBtn: string;
    tripSavedBanner: string;
    openStaffCardLink: string;
    staffCardTitle: string;
    announcementTitle: string;
    decisionTraceTitle: string;
    verifiedInfoLabel: string;
    unavailableInfoLabel: string;
    prefsAppliedLabel: string;
    openPlannerFallback: string;
    openRecoveryFallback: string;
  };
  upcomingPage: {
    badge: string;
    unavailableNoticeTitle: string;
    unavailableNoticeBody: string;
    plannedCapabilitiesTitle: string;
    dependenciesTitle: string;
    geminiDependencyLabel: string;
    transitDependencyLabel: string;
    personalizedContextLabel: string;
    personalizedContextReady: string;
    backHomeCta: string;
    customizePrefsCta: string;
    features: Record<
      Exclude<
        FeatureId,
        | 'home'
        | 'preferences'
        | 'aboutResponsibleAi'
        | 'visualNavigator'
        | 'aiAssistant'
        | 'journeyPlanner'
        | 'indoorNavigation'
        | 'journeyRecovery'
        | 'emergencyAssistance'
      >,
      {
        title: string;
        subtitle: string;
        summary: string;
        plannedItems: string[];
      }
    >;
  };
  aboutPage: {
    title: string;
    subtitle: string;
    missionTitle: string;
    missionBody: string;
    audienceTitle: string;
    audienceItems: string[];
    principlesTitle: string;
    principles: Array<{ title: string; body: string }>;
    architectureTitle: string;
    architectureItems: Array<{ label: string; value: string }>;
  };
  common: {
    on: string;
    off: string;
    required: string;
    notRequired: string;
    available: string;
    pending: string;
  };
  audioPage: {
    title: string;
    subtitle: string;
    privacyNote: string;
    recordBtn: string;
    stopRecordBtn: string;
    uploadAudioBtn: string;
    removeAudioBtn: string;
    supportedFormatsHint: string;
    previewLabel: string;
    questionLabel: string;
    questionPlaceholder: string;
    analyzeBtn: string;
    analyzingBtn: string;
    micUnsupportedError: string;
    micDeniedError: string;
    micNotFoundError: string;
    processingError: string;
    noAudioError: string;
    cancelledMessage: string;
    offlineReason: string;
    lastSavedSummaryTitle: string;
    clarityLabels: {
      clear: string;
      partially_unclear: string;
      unclear: string;
    };
    heardLanguageLabel: string;
    unclearWarningTitle: string;
    transcriptTitle: string;
    translationTitle: string;
    nextActionTitle: string;
    needsConfirmationTitle: string;
    visualAlertBanner: string;
  };
  assistanceCardPage: {
    title: string;
    subtitle: string;
    privacyNote: string;
    selectNeedsTitle: string;
    needs: Record<AssistanceNeedId, string>;
    customNoteLabel: string;
    customNotePlaceholder: string;
    generateBtn: string;
    generatingBtn: string;
    emptySelectionError: string;
    fullscreenBtn: string;
    exitFullscreenBtn: string;
    copyBtn: string;
    copiedBtn: string;
    readAloudBtn: string;
    shareBtn: string;
    downloadBtn: string;
    printBtn: string;
    cardBannerLabel: string;
  };
  issueReportPage: {
    title: string;
    subtitle: string;
    draftOnlyNotice: string;
    categoryLabel: string;
    categories: Record<AccessibilityIssueCategoryId, string>;
    stationLabel: string;
    stationPlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    generateBtn: string;
    generatingBtn: string;
    noImageError: string;
    noStationError: string;
    draftBadge: string;
    observedTitle: string;
    impactTitle: string;
    summaryTitle: string;
    correctiveActionTitle: string;
    unconfirmedTitle: string;
    reviewConfirmLabel: string;
  };
  offlineCard: {
    title: string;
    staleNoticeBadge: string;
    savedAtLabel: string;
    accessibilityLabel: string;
    retryConnectionBtn: string;
    emptyTitle: string;
    emptyBody: string;
    aiOfflineDisabledNote: string;
    viewSavedJourneyCta: string;
    statusBanner: {
      online: string;
      weak: string;
      offline: string;
      reconnecting: string;
      cachedDataBadge: string;
      datasetOutdatedBadge: string;
      updatedToast: string;
      syncErrorToast: string;
      quotaWarningToast: string;
      lastUpdatedPrefix: string;
      swUpdateReady: string;
      swUpdateBtn: string;
      retrySyncBtn: string;
      syncingBtn: string;
    };
    savedTripsTitle: string;
    saveCurrentTripBtn: string;
    tripNamePlaceholder: string;
    renameBtn: string;
    saveNameBtn: string;
    cancelBtn: string;
    deleteBtn: string;
    openOfflineBtn: string;
    recalculateOfflineBtn: string;
    recalculatedNotice: string;
    availabilityTitle: string;
    worksOfflineList: string[];
    requiresInternetList: string[];
    offlineDataStatusLabel: string;
    freshnessLabels: {
      fresh: string;
      cached: string;
      outdated: string;
      unavailable: string;
    };
  };
  lastMile: {
    title: string;
    honestyNote: string;
    openGoogleMapsBtn: string;
  };
  voiceSearch: {
    speakTripBtn: string;
    stopListeningBtn: string;
    speakOriginAria: string;
    speakDestinationAria: string;
    speakStationBtn: string;
    listeningPrompt: string;
    listeningSinglePrompt: string;
    heardPrefix: string;
    matchedTripMsg: string;
    matchedStationMsg: string;
    noMatchError: string;
    micDeniedError: string;
    unsupportedError: string;
  };
  cameraModal: {
    title: string;
    startingCamera: string;
    captureBtn: string;
    retakeBtn: string;
    usePhotoBtn: string;
    galleryBtn: string;
    switchCameraBtn: string;
    useFileFallbackBtn: string;
    closeBtn: string;
    permissionDeniedError: string;
    noCameraError: string;
    unsupportedError: string;
  };
  indoorPage: {
    badge: string;
    title: string;
    subtitle: string;
    honestyNotice: string;
    operationalBadge: string;
    selectStationLabel: string;
    selectStationPlaceholder: string;
    preferencesActiveNote: string;
    nonOperationalWarning: string;
    startLocationLabel: string;
    destLocationLabel: string;
    calculateRouteBtn: string;
    loadErrorFallback: string;
    mapUnavailableBadge: string;
    mapUnavailableTitle: string;
    mapUnavailableBody: string;
    zoomInLabel: string;
    zoomOutLabel: string;
    resetZoomLabel: string;
    noCoordinatesOnFloor: string;
    legendStart: string;
    legendDestination: string;
    stepFreeBadge: string;
    mayIncludeStairsBadge: string;
    distanceUnverified: string;
    readAllBtn: string;
    stepWord: string;
    prevStepBtn: string;
    nextStepBtn: string;
    restartBtn: string;
    aiAssistTitle: string;
    aiAssistPlaceholder: string;
    aiAssistBtn: string;
    facilitiesTitle: string;
    liveLiftWarning: string;
    facilityDocumented: string;
    facilityUnavailable: string;
    qrSectionTitle: string;
    qrHonestyNotice: string;
    qrValidateBtn: string;
    qrResolvedPrefix: string;
  };
  quickToolbar: {
    toolbarLabel: string;
    toggleBtn: string;
    readAloudBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    repeatBtn: string;
    largeTextBtn: string;
    largeTextShort: string;
    highContrastBtn: string;
    highContrastShort: string;
    simpleModeBtn: string;
    simpleModeShort: string;
    visualGuidanceBtn: string;
  };
  emergencyPage: {
    badge: string;
    title: string;
    subtitle: string;
    topBannerUrgent: string;
    contactsTitle: string;
    callBtnPrefix: string;
    confirmCallTitle: string;
    confirmCallBody: string;
    confirmCallProceedBtn: string;
    cancelBtn: string;
    unverifiedPhoneLabel: string;
    categoriesTitle: string;
    selectCategoryBtn: string;
    categories: Record<EmergencyCategoryId, { label: string; description: string }>;
    medicalSubLabel: string;
    situations: Record<EmergencySituationId, { label: string }>;
    guidanceTitlePrefix: string;
    doNotTitle: string;
    readAloudBtn: string;
    stopVoiceBtn: string;
    backToCategoriesBtn: string;
    quickAskTitle: string;
    quickAskPlaceholder: string;
    quickAskBtn: string;
    quickAskAnalyzing: string;
    quickAskOfflineNote: string;
    stationSectionTitle: string;
    unknownStationLabel: string;
    stationOperationalLabel: string;
    stationLinesLabel: string;
    stationAccessibilityLabel: string;
    openIndoorGuideBtn: string;
    reportTitle: string;
    privacyNotice: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    immediateNeedLabel: string;
    optionalContactLabel: string;
    optionalContactPlaceholder: string;
    submitReportBtn: string;
    submittingBtn: string;
    reportSuccessTitle: string;
    reportReferencePrefix: string;
    reportNotDispatchedNote: string;
    reportOfflineDisabled: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    brand: {
      name: 'MetroMitra',
      subtitle: 'Simple Metro Helper',
      tagline: 'Easy metro help in English, Marathi & Hindi',
      phaseBadge: 'Pune Metro Helper',
      skipToMain: 'Skip to main content',
    },
    languages: {
      en: 'English',
      mr: 'मराठी',
      hi: 'हिन्दी',
    },
    nav: {
      primarySection: 'Main Helper',
      aiModulesSection: 'More Metro Tools',
      supportSection: 'Settings & Help',
      moreMenu: 'Menu',
      closeMenu: 'Close menu',
      home: 'Home',
      journeyPlanner: 'Find Train',
      indoorNavigation: 'Inside Station Guide',
      visualNavigator: 'Read Sign Photo',
      announcementInterpreter: 'Listen to Audio',
      aiAssistant: 'Ask Helper',
      journeyRecovery: 'Lost / Missed Stop',
      smartAssistanceCard: 'Show Staff Card',
      issueReporting: 'Report Problem',
      preferences: 'My Comfort & Language',
      aboutResponsibleAi: 'Safety & Info',
      emergencyAssistance: 'Emergency Help',
      emergencyHelpShort: 'Emergency',
      bottomHome: 'Home',
      bottomPlanner: 'Route',
      bottomVisual: 'Photo',
      bottomAudio: 'Audio',
      bottomAssistant: 'Ask',
      bottomPreferences: 'Settings',
    },
    status: {
      ready: 'Ready',
      upcoming: 'Soon',
      online: 'Online',
      offline: 'No Internet',
      apiConnected: 'Connected',
      apiDisconnected: 'Disconnected',
      geminiReady: 'Helper Ready',
      geminiUnconfigured: 'Helper Setup Needed',
      transitUnpopulated: 'Map Loading',
      transitLoaded: 'Pune Metro Map Ready',
      checking: 'Checking…',
    },
    journeyStages: {
      pre_trip: 'Before starting trip',
      entering_station: 'Entering station',
      concourse: 'Near ticket counter',
      platform: 'Waiting on platform',
      on_train: 'Inside the train',
      interchange: 'Changing trains',
      exiting: 'Going out of station',
      disruption: 'Lost or need help',
    },
    home: {
      heroTitle: 'Where do you want to go?',
      heroDescription: 'Pick your start and end stations below, or tap a big button for photo or voice help.',
      listenWelcome: 'Listen to Guide',
      welcomeSpokenText:
        'Welcome to MetroMitra. Pick where you are and where you want to go, then tap Show My Route. Or tap Read Sign Photo to take a picture of any board at the station.',
      languageLabel: 'Choose Your Language',
      originLabel: 'From (Start Station)',
      originPlaceholder: 'Pick start station',
      destinationLabel: 'To (Where to Go)',
      destinationPlaceholder: 'Pick end station',
      swapStations: 'Swap',
      saveDraftAction: 'Save Trip',
      clearDraftAction: 'Clear',
      draftSavedMessage: 'Trip saved.',
      plannerNotice: 'Shows the train line, stops, and where to change trains.',
      journeySummaryTitle: 'Your Current Trip',
      journeySummaryEmpty: 'No trip chosen yet.',
      journeySummaryActive: 'Saved Trip',
      currentStationLabel: 'You are now at',
      openPlannerAction: 'Show My Route',
      openRecoveryAction: 'Missed Stop? Tap Here',
      primaryActionsTitle: 'More Easy Ways to Get Help',
      visualNavTitle: 'Read a Sign Photo',
      visualNavDesc: 'Take a photo of any station board or lift sign. We explain it in simple words.',
      visualNavCta: 'Take / Pick Photo',
      assistantTitle: 'Ask MetroMitra',
      assistantDesc: 'Ask any question about stations, lifts, or how to travel.',
      assistantCta: 'Ask a Question',
      preferencesSummaryTitle: 'Your Language & Comfort',
      editPreferencesCta: 'Change',
      activeProfileLabel: 'Traveller Type',
      activeAccessibilityLabel: 'Comfort Settings',
      noAccessibilityFlags: 'Standard display',
      featureAvailabilityTitle: 'What Works Now',
      featureAvailabilityDesc: 'Route finder, photo reader, question helper, and lost-stop help are ready.',
      connectivityTitle: 'Connection',
      networkLabel: 'Internet',
      backendHealthLabel: 'App Server',
      geminiServiceLabel: 'Smart Helper',
      transitDataLabel: 'Metro Map',
      responsibleAiTitle: 'Safe & Honest Help',
      responsibleAiSummary: 'We never guess train timings or lift status. Always check with station staff for live updates.',
      learnMoreCta: 'Read Rules',
    },
    profiles: {
      regular_commuter: {
        label: 'Daily Rider',
        description: 'Fast and simple everyday view.',
      },
      student: {
        label: 'Student',
        description: 'Quick routes for college and city travel.',
      },
      working_professional: {
        label: 'Office Commuter',
        description: 'Clear stations and train changes.',
      },
      senior_citizen: {
        label: 'Senior / Elder',
        description: 'Big letters, easy words, and lift help.',
      },
      first_time_traveller: {
        label: 'First Time on Metro',
        description: 'Extra-clear step-by-step help.',
      },
      tourist: {
        label: 'Visitor / Tourist',
        description: 'Easy help in English, Marathi, or Hindi.',
      },
      wheelchair_user: {
        label: 'Wheelchair User',
        description: 'Shows lift and ramp notes first, no stairs.',
      },
      custom: {
        label: 'My Own Choices',
        description: 'Pick each setting yourself.',
      },
    },
    preferenceFlags: {
      avoidStairs: {
        label: 'I want to avoid stairs',
        description: 'Prioritize lifts or ramps over staircases wherever documented.',
      },
      preferStepFree: {
        label: 'I prefer step-free routes',
        description: 'Highlight level access and lift reminders along the route.',
      },
      minimizeWalking: {
        label: 'I want minimum walking',
        description: 'Keep station transfers and walking guidance brief.',
      },
      wheelchairUser: {
        label: 'I use a wheelchair',
        description: 'Check documented lift/ramp support and always flag unconfirmed stations.',
      },
      extraTransferTime: {
        label: 'I need extra time to change platforms',
        description: 'Include extra transfer reminders at interchange stations.',
      },
      staffAssistanceNeeded: {
        label: 'I need assistance from metro staff',
        description: 'Remind me to check the help desk or show a bilingual staff card.',
      },
      simplifiedInstructions: {
        label: 'Simple instructions',
        description: 'Use short, calm numbered steps without complex terms.',
      },
      largeText: {
        label: 'Large text (difficulty seeing small text)',
        description: 'Increase text size across every screen for easier reading.',
      },
      highContrast: {
        label: 'High contrast',
        description: 'Strong black-and-white contrast, thick borders, and clear focus outlines.',
      },
      screenReaderFriendly: {
        label: 'Screen-reader-friendly controls',
        description: 'Add clear descriptive labels and structured navigation landmarks.',
      },
      voiceAssistance: {
        label: 'Spoken navigation instructions',
        description: 'Enable spoken read-aloud controls using your chosen language.',
      },
      hearingImpaired: {
        label: 'I have difficulty hearing announcements',
        description: 'Show announcements clearly as readable text with key highlights.',
      },
      visualAlerts: {
        label: 'Prefer visual alerts & highlights',
        description: 'Emphasize important station warnings and directions visually.',
      },
    },
    preferencesPage: {
      title: 'Accessibility & Language Settings',
      subtitle: 'Pick your mobility, visual, hearing, or language preferences. Everything saves automatically.',
      voluntaryNoticeTitle: 'Private & Your Choice',
      voluntaryNoticeBody: 'Only pick what helps you. Everything stays on your own device.',
      profileSectionTitle: '1. Who is travelling? (Optional)',
      profileSectionDesc: 'Choose what fits you best, or customize each toggle below.',
      applyProfileDefaultsLabel: 'Auto-turn on helpful settings for my selected profile',
      accessibilitySectionTitle: '2. Accessibility & Comfort Toggles',
      accessibilitySectionDesc: 'Turn ON anything you want.',
      mobilitySectionTitle: '2A. Mobility Preferences',
      mobilitySectionDesc: 'Choose step-free, lift, walking, and transfer time support.',
      visualSectionTitle: '2B. Visual & Voice Preferences',
      visualSectionDesc: 'Adjust text size, high contrast, screen reader support, and spoken instructions.',
      hearingSectionTitle: '2C. Hearing & Easy Reading Preferences',
      hearingSectionDesc: 'Visual announcement text, highlights, and simple step-by-step instructions.',
      speechRateTitle: 'Spoken Voice Speed',
      speechRateDesc: 'Choose slow, normal, or fast spoken navigation playback.',
      testVoiceBtn: 'Test Voice',
      speechRates: {
        slow: 'Slow & Clear',
        normal: 'Normal',
        fast: 'Faster',
      },
      languageSectionTitle: '3. Preferred Language',
      languageSectionDesc: 'All screens and spoken help will use this language.',
      resetButton: 'Reset All',
      savedBanner: 'Saved!',
      resetBanner: 'Settings reset to normal.',
      lastUpdatedLabel: 'Last saved',
      neverUpdated: 'Using normal settings',
    },
    aiGuidance: {
      observedTitle: 'What is in the photo / message',
      noObservations: 'No photo added.',
      meaningTitle: 'Simple Answer',
      nextActionTitle: 'What to do now',
      noNextActions: 'No extra steps needed.',
      accessibilityTitle: 'Lift & Comfort Notes',
      noAccessibilityNotes: 'No special notes.',
      evidenceTitle: 'Where this info comes from',
      confirmationTitle: 'Please check at the station',
      noUnknowns: 'Everything looks clear.',
      clarificationTitle: 'Need a clearer photo or detail',
      staffConfirmationAlert: 'Please ask a metro guard or staff member to be 100% sure about lifts or train timings.',
      evidenceLabels: {
        VERIFIED: 'Official Map',
        OBSERVED: 'Seen in Photo',
        UNCONFIRMED: 'Ask Staff',
      },
      sourceRefPrefix: 'Source',
      playVoice: 'Listen',
      stopVoice: 'Stop Voice',
      voiceUnavailable: 'Voice is not installed on this phone for this language. Please read the text below.',
      metaModelLabel: 'Model',
      metaLatencyLabel: 'Time',
      metaTokensLabel: 'Tokens',
      downgradedNote: 'unconfirmed item(s) marked Ask Staff',
      traceTitle: 'How we checked this for you',
      tracePreferencesLabel: 'Your settings used',
      traceToolsLabel: 'Map checks done',
      traceNoTools: 'Answered directly.',
      traceUnknownsLabel: 'Things to confirm at station',
    },
    transit: {
      searchPlaceholder: 'Type station name…',
      searchInputPlaceholder: 'Search station (e.g. Vanaz, PCMC)…',
      noStationsMatch: 'No station found.',
      interchangeBadge: 'Change Train Here',
      nonOperationalBadge: 'Closed / Not Open Yet',
      stopsUnit: 'stops',
      interchangeAt: 'Change train at',
      sameStationBadge: 'You are already there',
      routeUnavailableTitle: 'Cannot Start or End Here',
      documentedAccessibilityTitle: 'Lift & Ramp Help',
      liveConfirmationWarning: 'Ask station staff if the lift is working right now.',
      limitationsTitle: 'Map Source & Note',
      dataSourceLabel: 'Official Site',
      verifiedOnLabel: 'Checked on',
      unpopulatedMetricsNote: 'Ticket prices and exact train arrival times are not shown here — please check the station board.',
      skippedNoticePrefix: 'Train does not stop at',
      showAllStops: 'Show all station stops',
      hideAllStops: 'Hide station stops',
      getOnLabel: 'Get ON here',
      getOffLabel: 'Get OFF here',
      listenRoute: 'Listen to Route',
      stopListen: 'Stop Voice',
      detailsToggle: 'Lift notes & official map source',
      simpleStepsTitle: 'Simple Step-by-Step Navigation',
      accessibilityOverviewTitle: 'Accessibility & Lift Overview',
      stepFreeDocumentedBadge: 'Documented Step-Free Support',
      accessibilityUnavailableBadge: 'Accessibility information not available',
      confirmAtStationBadge: 'Confirm Live Status at Station',
      confirmedFeaturesLabel: 'Documented Station Features',
      unavailableAndStaffLabel: 'Unavailable Info & Staff Checks',
    },
    journeyPlannerPage: {
      title: 'Find Your Metro Train',
      subtitle: 'Pick where you are and where you want to go.',
      originLabel: 'From (Start Station)',
      destinationLabel: 'To (Where to Go)',
      swapBtn: 'Swap',
      calculateBtn: 'Show My Route',
      calculatingBtn: 'Finding route…',
      startJourneyBtn: 'Save This Trip',
      journeyStartedBanner: 'Trip saved! Look at the steps above as you travel.',
      currentStationSectionTitle: 'Update Where You Are Now',
      currentStationLabel: 'Which station are you at?',
      manualLocationNotice: 'We do not track your phone location. Pick your station yourself if you want.',
      preferenceSummaryTitle: 'Your comfort settings',
      recoveryLinkCta: 'Missed your stop? Get Help',
      offlineCalculatedNotice:
        'Route calculated offline using cached metro data. Accessibility details are unavailable offline — please confirm step-free access with station staff.',
      saveNamedTripBtn: 'Save Offline Trip',
      savedNamedTripBanner: 'Saved to your offline journeys.',
    },
    journeyRecoveryPage: {
      title: 'Journey Recovery & Help',
      subtitle: 'Tell us what happened and where you are. We calculate safe, data-backed recovery steps.',
      savedJourneyLabel: 'Saved Active Trip',
      scenarioLabel: '1. What problem happened?',
      scenarios: {
        missed_train: {
          label: 'I missed my train',
          description: 'The train departed before I boarded.',
        },
        wrong_train: {
          label: 'I boarded the wrong train',
          description: 'Got onto a train on the wrong line or trip.',
        },
        wrong_direction: {
          label: 'Travelling in wrong direction',
          description: 'Going toward the opposite terminal.',
        },
        missed_interchange: {
          label: 'I missed my interchange',
          description: 'Passed District Court / transfer station.',
        },
        missed_stop: {
          label: 'I missed my stop',
          description: 'My train went past my stop.',
        },
        wrong_station: {
          label: 'I got off at the wrong station',
          description: 'Exited or stepped down early/late.',
        },
        wrong_route: {
          label: 'Wrong route / line',
          description: 'Need a corrected train path.',
        },
        destination_change: {
          label: 'I want to change my destination',
          description: 'Re-plan from here to a new station.',
        },
        platform_confusion: {
          label: 'I cannot find my platform',
          description: 'Need verified line & sign guidance.',
        },
        accessible_alternative: {
          label: 'I need an accessible alternative',
          description: 'Prefer step-free & lift reminders.',
        },
        disruption: {
          label: 'Service disruption / stopped train',
          description: 'Check alternate path & staff check steps.',
        },
        other: {
          label: 'Another travel problem',
          description: 'Get orientation & staff card links.',
        },
      },
      currentStationLabel: '2. Which station are you at right now?',
      destinationLabel: '3. Where do you want to go?',
      destinationOptionalLabel: '3. Where do you want to go? (Optional)',
      optionalDetailsTitle: 'Optional journey details (original station, line, direction, note)',
      originalOriginLabel: 'Original starting station',
      lastKnownStationLabel: 'Last known station',
      currentLineLabel: 'Current metro line (if known)',
      unknownLineOption: 'Not sure / Unknown',
      travelDirectionLabel: 'Travel direction (if known)',
      travelDirectionPlaceholder: 'e.g., Toward PCMC / Vanaz',
      customNoteLabel: 'Short description (Optional)',
      customNotePlaceholder: 'e.g., Lift closed near gate 1',
      calculateRecoveryBtn: 'Calculate Recovery Steps',
      calculatingBtn: 'Calculating recovery…',
      applyRecoveryBtn: 'Save This Recovery Trip',
      appliedBanner: 'Recovery trip saved!',
      aiExplanationTitle: 'Easy Step-by-Step Explanation',
      aiUnavailablePrefix: 'Deterministic recovery plan shown above. Extra AI tip unavailable',
      noRealTimeTrainNote: 'Look at official station boards or ask staff before boarding. Live arrival times and platforms are not invented.',
      missingCurrentError: 'Please select the station where you are right now.',
      missingDestError: 'Please select your intended destination station.',
      backendErrorFallback: 'Unable to reach recovery server. Open Journey Planner or use your saved offline trip.',
      offlineCalculatedNotice:
        'Recovery guidance calculated offline using cached Pune Metro station data. Live train delays and disruptions cannot be verified without internet.',
      openPlannerFallbackBtn: 'Open Journey Planner',
      statusLabels: {
        route_calculated: 'Route Calculated',
        passenger_information_needed: 'Passenger Information Needed',
        information_unavailable: 'Information Unavailable',
        staff_confirmation_recommended: 'Staff Confirmation Recommended',
      },
      readAloudBtn: 'Read Instructions',
      situationCurrentLabel: 'Current Station',
      situationDestLabel: 'Intended Destination',
      notSetText: 'Not selected yet',
      comparisonLabel: 'Route Comparison',
      originalWasPrefix: 'Original was',
      verifiedFactsTitle: 'Verified Station & Route Facts',
      staffNotesTitle: 'Requires Station Confirmation',
      changeDestBtn: 'Change Destination',
      recalculateBtn: 'Recalculate',
      returnOriginalBtn: 'Return to Original Journey',
      askAiBtn: 'Ask AI Helper',
      reportProblemBtn: 'Report a Problem',
    },
    visualNavigatorPage: {
      headerBadge: 'AI Visual Navigator',
      title: 'Read Any Station Sign',
      subtitle: 'Take a photo of a metro board, map, or lift sign. We will explain what it says.',
      privacyNote: 'Your photo is processed in memory and not saved after reading.',
      capturePhotoBtn: 'Take Photo (Camera)',
      uploadImageBtn: 'Pick Photo from Phone',
      replaceImageBtn: 'Take New Photo',
      removeImageBtn: 'Remove Photo',
      supportedFormatsHint: 'Tap a button above to choose a clear photo (JPEG, PNG, WebP up to 4 MB).',
      previewAlt: 'Your photo',
      compressedInfo: 'Photo ready',
      journeyStageLabel: 'Where are you? (Optional)',
      currentStationLabel: 'Station name (Optional)',
      currentStationPlaceholder: 'e.g., Shivaji Nagar',
      questionLabel: 'Ask a question (Optional)',
      questionPlaceholder: 'e.g., Where is the lift? Which side to go?',
      quickQuestionsLabel: 'Quick tap questions:',
      quickQuestions: [
        'Find the lift',
        'Identify platform',
        'Explain this sign',
        'Find the exit',
      ],
      analyzeBtn: 'Read This Sign For Me',
      analyzingBtn: 'Reading photo…',
      analyzingDetailStatus: 'Extracting sign text, directional arrows, and station facilities…',
      cancelBtn: 'Stop',
      retryBtn: 'Try Again',
      followUpTitle: 'Ask another question about this photo',
      followUpPlaceholder: 'e.g., Tell me in shorter words',
      followUpBtn: 'Ask',
      unconfiguredNotice: 'Smart helper key is not set up on this computer yet.',
      noImageSelectedError: 'Please take or pick a photo first.',
      cancelledMessage: 'Stopped.',
      clientQualityTitle: 'Photo may be hard to read — check quality before analyzing',
      clientQualityIssues: {
        very_dark: 'Very dark image',
        low_light: 'Low-light photo',
        overexposed: 'Bright glare / overexposed',
        blurry: 'Looks blurry or out of focus',
        low_detail: 'Low detail / cropped area',
      },
      clientQualityTips: 'Tip: Move closer to the sign, keep your camera steady, improve lighting, and capture the full board.',
      offlineReason:
        'Sign photo OCR and visual AI analysis require an internet connection. You can still access your saved journey and station information.',
      lastSavedSummaryTitle: 'Last Saved Sign Guidance Summary (Offline Reference)',
      listenExplanationBtn: 'Listen to Explanation',
      listenTranslationBtn: 'Listen to Sign Translation',
      qualityWarningTitle: 'Photo Clarity Check',
      whatISeeTitle: 'What I Can See',
      textDetectedTitle: 'Text Detected (OCR)',
      detectedLangLabel: 'Detected Language',
      ocrUncertainBadge: 'Uncertain OCR',
      signsIdentifiedTitle: 'Signs Identified',
      directionInfoTitle: 'Direction Arrows Detected',
      arrowCautionNote: 'An arrow shows what the board indicates; confirm your route before walking.',
      platformInfoTitle: 'Platform & Metro Line Info',
      facilitiesTitle: 'Facilities Identified',
      facilityStatusLabels: {
        visually_observed: 'Visually Observed',
        verified_station_data: 'Verified Station Data',
        not_confirmed: 'Not Confirmed',
      },
    },
    assistantPage: {
      badge: 'Agentic Multimodal Assistant',
      title: 'Ask MetroMitra',
      subtitle: 'Tap a ready question below, speak, or attach a station photo or announcement clip.',
      contextBannerTitle: 'Your settings',
      journeyStageLabel: 'Where are you?',
      currentStationLabel: 'Station name (Optional)',
      currentStationPlaceholder: 'e.g., District Court',
      attachImageBtn: 'Add Photo',
      attachAudioBtn: 'Add Audio',
      removeAttachmentBtn: 'Remove',
      messageLabel: 'Write your question here',
      messagePlaceholder: 'e.g., How do I go from Vanaz to Swargate?',
      sendBtn: 'Ask',
      sendingBtn: 'Finding answer…',
      activeStatusMessage: 'Understanding your request and running verified transit tools…',
      cancelBtn: 'Stop',
      retryBtn: 'Try Again',
      resetConversationBtn: 'Start New Chat',
      emptyStateTitle: 'Tap any question to start',
      emptyStateBody: 'You can type in English, Marathi, or Hindi, speak, or attach a station photo or audio clip.',
      unconfiguredNotice: 'Smart helper key is not set up on this computer yet.',
      youLabel: 'You',
      assistantLabel: 'MetroMitra Helper',
      cancelledMessage: 'Stopped.',
      understoodLabel: 'Request Understood',
      fallbackNotice: 'AI narrative service was temporarily busy; verified deterministic transit results are shown below.',
      alternativeProviderNotice: 'AI assistant is temporarily using an alternative service.',
      toolsExecutedTitle: 'Verified Tools Used',
      saveTripBtn: 'Save This Trip',
      tripSavedBanner: 'Trip saved to your active journey!',
      openStaffCardLink: 'Open Staff Help Card',
      staffCardTitle: 'Multilingual Staff Assistance Card',
      announcementTitle: 'Announcement Translation',
      decisionTraceTitle: 'Agent Decision Trace & Verified Evidence',
      verifiedInfoLabel: 'Verified Information',
      unavailableInfoLabel: 'Needs Confirmation / Unavailable',
      prefsAppliedLabel: 'Preferences Applied',
      openPlannerFallback: 'Open Journey Planner',
      openRecoveryFallback: 'Open Journey Recovery',
    },
    upcomingPage: {
      badge: 'Coming Soon',
      unavailableNoticeTitle: 'Not Ready Yet',
      unavailableNoticeBody: 'This helper feature is coming soon. We never show fake answers.',
      plannedCapabilitiesTitle: 'What it will do soon',
      dependenciesTitle: 'Readiness',
      geminiDependencyLabel: 'Smart Helper',
      transitDependencyLabel: 'Metro Map',
      personalizedContextLabel: 'Your Comfort Settings',
      personalizedContextReady: 'Saved and ready',
      backHomeCta: 'Go to Home',
      customizePrefsCta: 'Change Settings',
      features: {
        announcementInterpreter: {
          title: 'Listen to Station Announcements',
          subtitle: 'Hear or read loud station announcements clearly in your language.',
          summary: 'Will turn noisy station loudspeaker announcements into clear text you can read or listen to.',
          plannedItems: [
            'Record station loudspeaker sound',
            'Show simple message in English, Marathi, or Hindi',
            'Highlight platform changes clearly',
          ],
        },
        smartAssistanceCard: {
          title: 'Show Staff Help Card',
          subtitle: 'A big card on your phone screen to show metro guards when you need help.',
          summary: 'Shows your destination and lift/wheelchair help request in big letters for station staff.',
          plannedItems: [
            'Big clear card in local languages',
            'Works even without internet once saved',
            'Shows only what you choose',
          ],
        },
        issueReporting: {
          title: 'Report Broken Lift or Sign',
          subtitle: 'Let others know if a lift is closed or a sign is missing.',
          summary: 'Helps passengers note down broken lifts, escalators, or blocked paths.',
          plannedItems: [
            'Pick broken lift, ramp, or sign problem',
            'Add an optional photo',
            'Simple tracking without fake ticket numbers',
          ],
        },
      },
    },
    aboutPage: {
      title: 'Safety & App Info',
      subtitle: 'MetroMitra AI — Easy, honest Pune Metro help for every passenger.',
      missionTitle: 'Why We Built This',
      missionBody:
        'MetroMitra helps anyone — daily riders, elders, students, tourists, and first-time travellers — use the Pune Metro easily in English, Marathi, or Hindi.',
      audienceTitle: 'Made For Everyone',
      audienceItems: [
        'First-time riders who feel unsure at big metro stations',
        'Elders and people who prefer big letters, voice help, and lifts',
        'Daily commuters, students, and visitors speaking Marathi, Hindi, or English',
        'Wheelchair users needing step-free station reminders',
      ],
      principlesTitle: 'Our Safety Promises',
      principles: [
        {
          title: 'No Fake Train Times or Guesses',
          body: 'Routes use official Pune Metro station lists. If a photo is blurry or live lift status is unknown, we tell you clearly to ask station staff.',
        },
        {
          title: 'Your Privacy Comes First',
          body: 'No login needed, no GPS tracking, and uploaded photos are deleted from memory right after reading.',
        },
        {
          title: 'You Control Your Settings',
          body: 'We never guess disability or personal details from photos. You choose only what helps you.',
        },
        {
          title: 'Works in Your Language',
          body: 'Use English, Marathi, or Hindi with a Listen button so anyone can hear instructions out loud.',
        },
      ],
      architectureTitle: 'Technical Summary (For Reviewers)',
      architectureItems: [
        { label: 'Frontend', value: 'React 19, Vite, TypeScript, Tailwind CSS, Browser SpeechSynthesis' },
        { label: 'Backend', value: 'Node.js, Express, TypeScript, Deterministic Dijkstra Route Engine' },
        { label: 'AI Engine', value: 'Google Gen AI SDK (@google/genai) + Native Function Calling + Evidence Validator' },
        { label: 'Transit Data', value: 'Verified Pune Metro Purple & Aqua Lines (punemetrorail.org)' },
      ],
    },
    common: {
      on: 'On',
      off: 'Off',
      required: 'Needed',
      notRequired: 'Not needed',
      available: 'Ready',
      pending: 'Soon',
    },
    audioPage: {
      title: 'Listen to Audio Announcement',
      subtitle: 'Record or upload a metro announcement to read it simply in your language.',
      privacyNote: 'Recordings stop automatically after 45 seconds and are never stored permanently.',
      recordBtn: 'Record Announcement',
      stopRecordBtn: 'Stop Recording',
      uploadAudioBtn: 'Upload Audio File',
      removeAudioBtn: 'Remove Audio',
      supportedFormatsHint: 'Supports WEBM, MP3, WAV, OGG, M4A, AAC, MP4 audio, or FLAC (max 4 MB).',
      previewLabel: 'Recorded or uploaded audio preview',
      questionLabel: 'Optional Question',
      questionPlaceholder: 'Example: Which platform should I wait on?',
      analyzeBtn: 'Understand Announcement',
      analyzingBtn: 'Listening...',
      micUnsupportedError: 'Microphone recording is unavailable in this browser. Please upload an audio file instead.',
      micDeniedError: 'Microphone permission was denied. Allow mic access or upload an audio file instead.',
      micNotFoundError: 'No microphone was found on this device. Please upload an audio file instead.',
      processingError: 'Could not read that audio clip. Please try recording again.',
      noAudioError: 'Record or upload an announcement audio clip first.',
      offlineReason:
        'Announcement interpretation requires an internet connection. You can still access your saved journey and station information.',
      lastSavedSummaryTitle: 'Last Saved Announcement Summary (Offline Reference)',
      cancelledMessage: 'Audio analysis was cancelled.',
      clarityLabels: {
        clear: 'Clear Audio',
        partially_unclear: 'Partially Unclear — Confirm Details',
        unclear: 'Unclear Audio — Staff Check Needed',
      },
      heardLanguageLabel: 'Heard Language',
      unclearWarningTitle: 'Please Confirm With Station Staff',
      transcriptTitle: 'What Was Heard',
      translationTitle: 'Meaning In Your Language',
      nextActionTitle: 'What To Do Next',
      needsConfirmationTitle: 'Unclear or Unconfirmed Details',
      visualAlertBanner: 'Visual Alert: Important announcement text shown below — confirm platform display at the station.',
    },
    assistanceCardPage: {
      title: 'Show Staff Help Card',
      subtitle: 'Create a large, easy-to-read card in English, Marathi, and Hindi to show station staff.',
      privacyNote: 'Only the help options you choose are written on your card. Nothing extra is added.',
      selectNeedsTitle: 'Tap what help you need:',
      needs: {
        finding_lift: 'Finding a lift (elevator)',
        avoid_stairs: 'Avoiding stairs',
        finding_platform: 'Finding my metro platform',
        ticket_instructions: 'Understanding ticket or gate steps',
        finding_staff: 'Finding station staff for help',
        accessible_navigation: 'Need step-free accessible way',
        language_barrier: 'Need help understanding Marathi / Hindi / English',
      },
      customNoteLabel: 'Extra Note (Optional)',
      customNotePlaceholder: 'Example: Going to Pune Railway Station platform',
      generateBtn: 'Make Help Card',
      generatingBtn: 'Making Card...',
      emptySelectionError: 'Please choose at least one help option or write a short note.',
      fullscreenBtn: 'Big Full Screen',
      exitFullscreenBtn: 'Close Full Screen',
      copyBtn: 'Copy Text',
      copiedBtn: 'Copied!',
      readAloudBtn: 'Read Aloud',
      shareBtn: 'Share',
      downloadBtn: 'Save Text',
      printBtn: 'Print Card',
      cardBannerLabel: 'Passenger Help Card',
    },
    issueReportPage: {
      title: 'Report Station Problem',
      subtitle: 'Take a photo of a blocked lift, ramp, or broken sign to prepare a draft report.',
      draftOnlyNotice: 'Draft stays on your device for review. MetroMitra never auto-submits or invents official ticket numbers.',
      categoryLabel: 'What problem did you see?',
      categories: {
        obstructed_passage: 'Blocked Walking Path',
        damaged_signage: 'Damaged or Missing Sign',
        accessibility_barrier: 'Accessibility Barrier',
        blocked_ramp: 'Blocked Wheelchair Ramp',
        unclear_passenger_info: 'Confusing Passenger Notice',
        other_infrastructure: 'Other Station Problem',
      },
      stationLabel: 'Confirm Station Name',
      stationPlaceholder: 'Select station',
      descriptionLabel: 'Short Note (Optional)',
      descriptionPlaceholder: 'Example: Construction barrier blocking ramp near Gate 2',
      generateBtn: 'Prepare Draft Report',
      generatingBtn: 'Preparing Draft...',
      noImageError: 'Please capture or upload a photo of the problem first.',
      noStationError: 'Please select and confirm the station name first.',
      draftBadge: 'Review Draft — Not Auto-Submitted',
      observedTitle: 'Seen In Photo',
      impactTitle: 'How It Affects Passengers',
      summaryTitle: 'Draft Summary',
      correctiveActionTitle: 'Suggested Inspection / Fix',
      unconfirmedTitle: 'Details Not Shown / Unconfirmed',
      reviewConfirmLabel: 'I have checked this draft and confirmed the station and visible details before copying or sharing.',
    },
    offlineCard: {
      title: 'Saved Offline Trip',
      staleNoticeBadge: 'Offline Cached Mode',
      savedAtLabel: 'Saved on',
      accessibilityLabel: 'Saved Accessibility Notes',
      retryConnectionBtn: 'Retry Connection',
      emptyTitle: 'No Saved Journeys Yet',
      emptyBody: 'Plan a metro route when online or from cached stations and save it for offline viewing.',
      aiOfflineDisabledNote:
        'AI assistant, photo sign OCR, audio interpretation, and live service alerts require internet. Saved routes and station data work offline.',
      viewSavedJourneyCta: 'Open Saved Offline Trip',
      statusBanner: {
        online: 'Online',
        weak: 'Weak internet connection — offline fallback ready',
        offline: 'Offline mode — showing cached metro data',
        reconnecting: 'Back online — syncing station data…',
        cachedDataBadge: 'Calculated offline from cached data',
        datasetOutdatedBadge: 'Cached metro data may be outdated — refresh when online',
        updatedToast: 'Station data updated',
        syncErrorToast: 'Could not refresh station data — using cached copy',
        quotaWarningToast: 'Device storage is nearly full — older trips may not save',
        lastUpdatedPrefix: 'Last updated',
        swUpdateReady: 'App update ready',
        swUpdateBtn: 'Update App',
        retrySyncBtn: 'Retry / Sync',
        syncingBtn: 'Syncing…',
      },
      savedTripsTitle: 'Saved Journeys (Available Offline)',
      saveCurrentTripBtn: 'Save Trip Offline',
      tripNamePlaceholder: 'Name this trip (optional)',
      renameBtn: 'Rename',
      saveNameBtn: 'Save',
      cancelBtn: 'Cancel',
      deleteBtn: 'Delete',
      openOfflineBtn: 'View Route',
      recalculateOfflineBtn: 'Recalculate Offline',
      recalculatedNotice: 'Recalculated locally from cached Pune Metro station data.',
      availabilityTitle: 'What Works Offline vs Requires Internet',
      worksOfflineList: [
        'Saved journeys, rename & local route calculation',
        'Cached Pune Metro station & line directory',
        'Emergency / Smart Staff Assistance Card',
        'Station indoor navigation guide',
      ],
      requiresInternetList: [
        'Live Gemini AI assistant chat & reasoning',
        'Camera / uploaded sign photo OCR analysis',
        'Audio announcement interpretation',
        'Live delays, disruptions & real-time lift status',
      ],
      offlineDataStatusLabel: 'Offline Metro Data',
      freshnessLabels: {
        fresh: 'Fresh Data',
        cached: 'Cached Data',
        outdated: 'Outdated Data',
        unavailable: 'Not Cached Yet',
      },
    },
    lastMile: {
      title: 'Directions Near Destination',
      honestyNote: 'Opens destination station on Google Maps. Local bus fares and walking times are not stored here.',
      openGoogleMapsBtn: 'Open in Google Maps',
    },
    voiceSearch: {
      speakTripBtn: 'Speak & Search',
      stopListeningBtn: 'Listening... Tap to Stop',
      speakOriginAria: 'Speak starting station',
      speakDestinationAria: 'Speak destination station',
      speakStationBtn: 'Speak',
      listeningPrompt: 'Speak both stations, e.g. "Vanaz to Swargate" or "PCMC to District Court"...',
      listeningSinglePrompt: 'Speak the station name clearly now...',
      heardPrefix: 'Heard',
      matchedTripMsg: 'Matched route',
      matchedStationMsg: 'Selected station',
      noMatchError: 'Could not match a Pune Metro station from what was heard. Please speak again or select from the list.',
      micDeniedError: 'Microphone permission denied. Allow mic access in browser settings or pick from the list.',
      unsupportedError: 'Instant voice search is unavailable in this browser. Try Chrome, Edge, or select from the list.',
    },
    cameraModal: {
      title: 'Camera Photo',
      startingCamera: 'Starting camera...',
      captureBtn: 'Click Photo',
      retakeBtn: 'Retake Photo',
      usePhotoBtn: 'Use This Photo',
      galleryBtn: 'Gallery',
      switchCameraBtn: 'Flip Camera',
      useFileFallbackBtn: 'Pick Photo File Instead',
      closeBtn: 'Close',
      permissionDeniedError: 'Camera permission was denied. Allow camera access or pick a photo file instead.',
      noCameraError: 'No camera was detected on this device. Please pick a photo file instead.',
      unsupportedError: 'Live camera preview is unavailable in this browser. Pick a photo file instead.',
    },
    indoorPage: {
      badge: 'Inside Station Navigation',
      title: 'Station Indoor Guide',
      subtitle: 'Check documented station lifts, ramps, facilities, and verified indoor paths.',
      honestyNotice: 'Only verified station facility data and verified indoor maps are shown. Unverified layouts or distances are never invented.',
      operationalBadge: 'Open for Passengers',
      selectStationLabel: 'Select Pune Metro Station',
      selectStationPlaceholder: '-- Choose Station --',
      preferencesActiveNote: 'Your accessibility settings active',
      nonOperationalWarning: 'This station is currently non-operational. Indoor navigation is disabled.',
      startLocationLabel: 'Starting Location',
      destLocationLabel: 'Destination Inside Station',
      calculateRouteBtn: 'Show Indoor Path',
      loadErrorFallback: 'Unable to load indoor station details.',
      mapUnavailableBadge: 'Verified Indoor Blueprint Unavailable',
      mapUnavailableTitle: 'Verified Indoor Station Map Not Published Yet',
      mapUnavailableBody: 'Verified floor coordinates, gate layouts, and platform connections for this station are not yet in the dataset. Use Read Sign Photo or Show Staff Help Card inside the station.',
      zoomInLabel: 'Zoom in',
      zoomOutLabel: 'Zoom out',
      resetZoomLabel: 'Reset',
      noCoordinatesOnFloor: 'Floor layout coordinates are unavailable for visual rendering.',
      legendStart: 'Start',
      legendDestination: 'Destination',
      stepFreeBadge: 'Step-Free Path Verified',
      mayIncludeStairsBadge: 'May Include Stairs',
      distanceUnverified: 'Distance unverified',
      readAllBtn: 'Read Steps Aloud',
      stepWord: 'Step',
      prevStepBtn: 'Previous Step',
      nextStepBtn: 'Next Step',
      restartBtn: 'Restart',
      aiAssistTitle: 'Simplify or Ask About This Route (AI)',
      aiAssistPlaceholder: 'e.g., Explain step 2 in simpler words',
      aiAssistBtn: 'Ask AI Helper',
      facilitiesTitle: 'Documented Station Facilities',
      liveLiftWarning: 'Live lift status is unconfirmed — please verify with station staff before relying on a lift.',
      facilityDocumented: 'Documented',
      facilityUnavailable: 'Unavailable / Unconfirmed',
      qrSectionTitle: 'QR Code Starting Location (Architecture Ready)',
      qrHonestyNotice: 'QR scanning awaits verified station QR markers and an active scanner. You can validate a QR payload string against verified maps below.',
      qrValidateBtn: 'Validate QR Payload',
      qrResolvedPrefix: 'QR matched',
    },
    quickToolbar: {
      toolbarLabel: 'Accessibility quick actions',
      toggleBtn: 'Accessibility Tools',
      readAloudBtn: 'Read Aloud',
      pauseBtn: 'Pause',
      resumeBtn: 'Resume',
      repeatBtn: 'Repeat Last',
      largeTextBtn: 'Large Text',
      largeTextShort: 'Large Text',
      highContrastBtn: 'High Contrast',
      highContrastShort: 'High Contrast',
      simpleModeBtn: 'Simple Mode',
      simpleModeShort: 'Simple Mode',
      visualGuidanceBtn: 'Visual Sign Reader',
    },
    emergencyPage: {
      badge: 'Emergency & Urgent Safety',
      title: 'Emergency Help',
      subtitle: 'Fast, clear safety steps and official emergency contacts during urgent station situations.',
      topBannerUrgent: 'For life-threatening danger, medical emergencies, or fires, call 112 or alert nearby station staff immediately.',
      contactsTitle: 'Verified Emergency Contacts & Staff Support',
      callBtnPrefix: 'Call',
      confirmCallTitle: 'Confirm Phone Call',
      confirmCallBody: 'Open your phone app to dial National Emergency Helpline 112 (Police, Fire, Ambulance)?',
      confirmCallProceedBtn: 'Yes, Call 112 Now',
      cancelBtn: 'Cancel',
      unverifiedPhoneLabel: 'Direct phone number not verified here — speak with nearby metro staff',
      categoriesTitle: 'What is happening?',
      selectCategoryBtn: 'Get Help Steps',
      categories: {
        medical_help: {
          label: 'Medical Help',
          description: 'Medical emergency, feeling unwell, injury, or fall.',
        },
        personal_safety: {
          label: 'Personal Safety',
          description: 'Harassment, threats, or feeling unsafe.',
        },
        lost_child: {
          label: 'Lost Child / Separated Person',
          description: 'Child or family member separated at the station.',
        },
        lost_belongings: {
          label: 'Lost Belongings',
          description: 'Missing bag, wallet, phone, or dropped item.',
        },
        fire_smoke: {
          label: 'Fire or Smoke',
          description: 'Smoke, flames, burning smell, or evacuation alert.',
        },
        suspicious_item: {
          label: 'Suspicious Item',
          description: 'Unattended bag, package, or suspicious activity.',
        },
        accessibility_assistance: {
          label: 'Accessibility Assistance',
          description: 'Urgent wheelchair help or trapped in a lift.',
        },
        other_emergency: {
          label: 'Other Emergency',
          description: 'Any other urgent safety issue inside the metro.',
        },
      },
      medicalSubLabel: 'Specify situation:',
      situations: {
        medical_emergency: { label: 'Medical Emergency' },
        feeling_unwell: { label: 'Feeling Unwell' },
        injury_fall: { label: 'Injury or Fall' },
        lost_child: { label: 'Lost Child / Separated Person' },
        lost_belongings: { label: 'Lost Belongings' },
        personal_safety: { label: 'Personal Safety / Harassment' },
        fire_smoke: { label: 'Fire or Smoke' },
        suspicious_item: { label: 'Suspicious or Unattended Item' },
        accessibility_emergency: { label: 'Accessibility Emergency' },
        other_emergency: { label: 'Other Urgent Situation' },
      },
      guidanceTitlePrefix: 'Immediate Safety Steps',
      doNotTitle: 'Important Safety Warnings (Do NOT)',
      readAloudBtn: 'Read Steps Aloud',
      stopVoiceBtn: 'Stop Voice',
      backToCategoriesBtn: 'Back to Emergency Categories',
      quickAskTitle: 'Or describe what happened (Text / Voice)',
      quickAskPlaceholder: 'e.g. "Someone has fallen" or "I see smoke at the station"',
      quickAskBtn: 'Identify Situation & Show Steps',
      quickAskAnalyzing: 'Checking safety guidance…',
      quickAskOfflineNote: 'Using verified offline safety rules (no internet / AI needed).',
      stationSectionTitle: 'Station Information',
      unknownStationLabel: 'I do not know my current station',
      stationOperationalLabel: 'Station Status',
      stationLinesLabel: 'Metro Line(s)',
      stationAccessibilityLabel: 'Documented Station Facilities',
      openIndoorGuideBtn: 'Open Indoor Station Guide',
      reportTitle: 'Optional Safety / Emergency Incident Note',
      privacyNotice: 'Privacy & Safety Notice: Provide only minimal details if safe to do so. Do not include sensitive personal data. Submitting an in-app note is optional and never delays instructions.',
      descriptionLabel: 'Short description (optional)',
      descriptionPlaceholder: 'Briefly describe what happened or where you are (platform, gate, coach)…',
      immediateNeedLabel: 'Immediate human assistance is needed right now',
      optionalContactLabel: 'Optional phone/callback note (only if needed)',
      optionalContactPlaceholder: 'Optional — leave blank if you prefer',
      submitReportBtn: 'Submit Incident Report',
      submittingBtn: 'Submitting…',
      reportSuccessTitle: 'Incident Report Recorded',
      reportReferencePrefix: 'Reference ID',
      reportNotDispatchedNote: 'Note: In-app submission records an incident draft only and does NOT automatically dispatch metro staff. Please also inform nearby staff or call 112.',
      reportOfflineDisabled: 'You are offline — online report submission cannot reach metro staff. Contact 112 or nearby station staff directly.',
    },
  },

  mr: {
    brand: {
      name: 'MetroMitra',
      subtitle: 'सोपा मेट्रो मदतनीस',
      tagline: 'मराठी, हिंदी आणि इंग्रजीमध्ये सोपी मेट्रो मदत',
      phaseBadge: 'पुणे मेट्रो मदत',
      skipToMain: 'मुख्य भागावर जा',
    },
    languages: {
      en: 'English',
      mr: 'मराठी',
      hi: 'हिन्दी',
    },
    nav: {
      primarySection: 'मुख्य मदत',
      aiModulesSection: 'अधिक मेट्रो साधने',
      supportSection: 'सेटिंग्ज व माहिती',
      moreMenu: 'मेनू',
      closeMenu: 'मेनू बंद करा',
      home: 'मुख्यपृष्ठ',
      journeyPlanner: 'मेट्रो शोधा',
      indoorNavigation: 'स्थानक अंतर्गत मार्ग',
      visualNavigator: 'फोटो पाटी वाचा',
      announcementInterpreter: 'घोषणा ऐका',
      aiAssistant: 'मदत विचारा',
      journeyRecovery: 'चुकलात? रस्ता शोधा',
      smartAssistanceCard: 'कर्मचारी मदत कार्ड',
      issueReporting: 'अडचण कळवा',
      preferences: 'माझी सोय व भाषा',
      aboutResponsibleAi: 'सुरक्षितता व माहिती',
      emergencyAssistance: 'आपत्कालीन मदत',
      emergencyHelpShort: 'आपत्कालीन',
      bottomHome: 'मुख्य',
      bottomPlanner: 'रस्ता',
      bottomVisual: 'फोटो',
      bottomAudio: 'ऐका',
      bottomAssistant: 'विचारा',
      bottomPreferences: 'सेटिंग्ज',
    },
    status: {
      ready: 'तयार',
      upcoming: 'लवकरच',
      online: 'ऑनलाइन',
      offline: 'इंटरनेट नाही',
      apiConnected: 'जोडलेले आहे',
      apiDisconnected: 'संपर्क नाही',
      geminiReady: 'मदतनीस तयार',
      geminiUnconfigured: 'मदतनीस सेटअप बाकी',
      transitUnpopulated: 'नकाशा प्रतीक्षेत',
      transitLoaded: 'पुणे मेट्रो नकाशा तयार',
      checking: 'तपासत आहे…',
    },
    journeyStages: {
      pre_trip: 'प्रवासापूर्वी',
      entering_station: 'स्थानकात जाताना',
      concourse: 'तिकीट खिडकीजवळ',
      platform: 'प्लॅटफॉर्मवर थांबलोय',
      on_train: 'मेट्रो गाडीत आहे',
      interchange: 'गाडी बदलताना',
      exiting: 'बाहेर पडताना',
      disruption: 'चुकलो आहे / मदत हवी',
    },
    home: {
      heroTitle: 'तुम्हाला कोठे जायचे आहे?',
      heroDescription: 'खालून सुरुवात आणि शेवटचे स्थानक निवडा, किंवा फोटो व बोलून मदतीसाठी मोठे बटण दाबा.',
      listenWelcome: 'ऐकून समजून घ्या',
      welcomeSpokenText:
        'मेट्रो मित्रमध्ये आपले स्वागत आहे. तुम्ही सध्या कोठे आहात आणि कोठे जायचे आहे ते निवडा, आणि माझा रस्ता दाखवा वर दाबा. किंवा स्थानकावरील पाटीचा फोटो काढून वाचण्यासाठी फोटो पाटी वाचा वर दाबा.',
      languageLabel: 'तुमची भाषा निवडा',
      originLabel: 'कुठून (सध्याचे स्थानक)',
      originPlaceholder: 'स्थानक निवडा',
      destinationLabel: 'कोठे जायचे (शेवटचे स्थानक)',
      destinationPlaceholder: 'स्थानक निवडा',
      swapStations: 'उलट करा',
      saveDraftAction: 'जतन करा',
      clearDraftAction: 'पुसा',
      draftSavedMessage: 'प्रवास जतन झाला.',
      plannerNotice: 'कोणती गाडी पकडायची आणि गाडी कोठे बदलायची ते सोप्या शब्दांत दाखवते.',
      journeySummaryTitle: 'तुमचा सध्याचा प्रवास',
      journeySummaryEmpty: 'अद्याप कोणताही प्रवास निवडलेला नाही.',
      journeySummaryActive: 'जतन केलेला प्रवास',
      currentStationLabel: 'तुम्ही सध्या येथे आहात',
      openPlannerAction: 'माझा रस्ता दाखवा',
      openRecoveryAction: 'थांबा चुकला? येथे दाबा',
      primaryActionsTitle: 'मदतीचे सोपे मार्ग',
      visualNavTitle: 'पाटीचा फोटो वाचा',
      visualNavDesc: 'स्थानकावरील पाटी, नकाशा किंवा लिफ्ट चिन्हाचा फोटो काढा. आम्ही सोप्या मराठीत समजावून सांगू.',
      visualNavCta: 'फोटो काढा / निवडा',
      assistantTitle: 'मदत विचारा',
      assistantDesc: 'स्थानक, लिफ्ट किंवा मेट्रो रस्त्याबद्दल काहीही विचारा.',
      assistantCta: 'प्रश्न विचारा',
      preferencesSummaryTitle: 'तुमची भाषा व सोय',
      editPreferencesCta: 'बदला',
      activeProfileLabel: 'प्रवासी प्रकार',
      activeAccessibilityLabel: 'तुमची सोय',
      noAccessibilityFlags: 'साधी मांडणी',
      featureAvailabilityTitle: 'सध्या काय सुरू आहे',
      featureAvailabilityDesc: 'रस्ता शोधक, फोटो वाचक, प्रश्न मदत आणि चुकल्यास मदत सुरू आहे.',
      connectivityTitle: 'जोडणी',
      networkLabel: 'इंटरनेट',
      backendHealthLabel: 'सर्व्हर',
      geminiServiceLabel: 'स्मार्ट मदतनीस',
      transitDataLabel: 'मेट्रो नकाशा',
      responsibleAiTitle: 'सुरक्षित आणि खरी मदत',
      responsibleAiSummary: 'आम्ही गाडीची वेळ किंवा लिफ्टबद्दल खोटा अंदाज देत नाही. थेट खात्रीसाठी स्थानक कर्मचाऱ्यांना विचारा.',
      learnMoreCta: 'नियम वाचा',
    },
    profiles: {
      regular_commuter: {
        label: 'रोजचा प्रवासी',
        description: 'रोजच्या प्रवासासाठी जलद आणि सोपे.',
      },
      student: {
        label: 'विद्यार्थी',
        description: 'कॉलेज आणि शहरातील प्रवासासाठी सोपा रस्ता.',
      },
      working_professional: {
        label: 'कामानिमित्त प्रवासी',
        description: 'स्पष्ट स्थानके आणि गाडी बदलण्याची माहिती.',
      },
      senior_citizen: {
        label: 'ज्येष्ठ / वडीलधारी',
        description: 'मोठी अक्षरे, सोपे शब्द आणि लिफ्टची मदत.',
      },
      first_time_traveller: {
        label: 'पहिल्यांदा प्रवास',
        description: 'अगदी पहिल्यांदा मेट्रो वापरणाऱ्यांसाठी सोपी मदत.',
      },
      tourist: {
        label: 'पाहुणे / पर्यटक',
        description: 'मराठी, हिंदी किंवा इंग्रजीमध्ये सोपे मार्गदर्शन.',
      },
      wheelchair_user: {
        label: 'व्हीलचेअर वापरणारे',
        description: 'पायऱ्या नको; फक्त लिफ्ट आणि रॅम्पची माहिती.',
      },
      custom: {
        label: 'माझी स्वतःची निवड',
        description: 'प्रत्येक सोय स्वतः निवडा.',
      },
    },
    preferenceFlags: {
      avoidStairs: {
        label: 'मला पायऱ्या टाळायच्या आहेत',
        description: 'पायऱ्यांऐवजी लिफ्ट किंवा रॅम्पला प्राधान्य द्या.',
      },
      preferStepFree: {
        label: 'मला पायऱ्यांशिवाय सपाट मार्ग हवा आहे',
        description: 'सपाट रस्ता आणि लिफ्टची माहिती प्राधान्याने दाखवा.',
      },
      minimizeWalking: {
        label: 'कमी चालणे आवश्यक',
        description: 'स्थानकात चालण्याचे मार्गदर्शन संक्षिप्त ठेवा.',
      },
      wheelchairUser: {
        label: 'मी व्हीलचेअर वापरतो',
        description: 'लिफ्ट व रॅम्पची नोंद तपासा आणि खात्री नसल्यास स्पष्ट इशारा द्या.',
      },
      extraTransferTime: {
        label: 'लाइन बदलण्यासाठी जादा वेळ लागतो',
        description: 'गाडी बदलताना शांतपणे वेळ घेण्याची सूचना दाखवा.',
      },
      staffAssistanceNeeded: {
        label: 'मला मेट्रो कर्मचाऱ्यांची मदत हवी आहे',
        description: 'मदत कक्ष आणि बहुभाषिक कार्डचा सल्ला दाखवा.',
      },
      simplifiedInstructions: {
        label: 'सोपे छोटे निर्देश (Simple Mode)',
        description: 'लहान, सोप्या व क्रमांकित पायऱ्यांमध्ये मार्गदर्शन दाखवा.',
      },
      largeText: {
        label: 'मोठी अक्षरे (लहान अक्षर दिसण्यास त्रास)',
        description: 'सर्व स्क्रीनवरील अक्षरे मोठी आणि स्पष्ट करा.',
      },
      highContrast: {
        label: 'उच्च कॉन्ट्रास्ट (High Contrast)',
        description: 'गडद काळ्या-पांढऱ्या रंगात स्पष्ट कडा आणि फोकस दाखवा.',
      },
      screenReaderFriendly: {
        label: 'स्क्रीन-रीडर अनुकूल नियंत्रणे',
        description: 'बटणे व नॅव्हिगेशनसाठी स्पष्ट वर्णनात्मक लेबल्स वापरा.',
      },
      voiceAssistance: {
        label: 'बोलून मार्गदर्शन (Voice Navigation)',
        description: 'तुमच्या भाषेत मोठ्याने वाचून दाखवण्याची सोय सुरू ठेवा.',
      },
      hearingImpaired: {
        label: 'मला घोषणा ऐकण्यास त्रास होतो',
        description: 'स्थानकावरील घोषणा वाचनीय मजकुरात आणि हायलाइट करून दाखवा.',
      },
      visualAlerts: {
        label: 'महत्त्वाच्या सूचना दृश्यात्मक हायलाइट करा',
        description: 'सूचना आणि दिशानिर्देश ठळक चौकटीत दाखवा.',
      },
    },
    preferencesPage: {
      title: 'प्रवास सोय, सुलभता व भाषा',
      subtitle: 'चालणे, दिसणे, ऐकणे आणि भाषेची पसंती निवडा. सर्व आपोआप जतन होते.',
      voluntaryNoticeTitle: 'तुमची पसंती व गोपनीयता',
      voluntaryNoticeBody: 'जे तुम्हाला सोयीचे वाटेल तेच निवडा. सर्व माहिती फक्त तुमच्या फोनवर राहते.',
      profileSectionTitle: '१. प्रवासी कोण आहे? (ऐच्छिक)',
      profileSectionDesc: 'तुमच्यासाठी योग्य पर्याय निवडा किंवा खाली स्वतंत्र बटणे बदला.',
      applyProfileDefaultsLabel: 'निवडीनुसार सोयीचे पर्याय आपोआप सुरू करा',
      accessibilitySectionTitle: '२. सुलभता आणि सोयीची सेटिंग्ज',
      accessibilitySectionDesc: 'गरजेनुसार खालील बटणे सुरू करा.',
      mobilitySectionTitle: '२अ. हालचाल व प्रवास सोय',
      mobilitySectionDesc: 'पायऱ्या टाळणे, व्हीलचेअर, लिफ्ट आणि कर्मचाऱ्यांची मदत निवडा.',
      visualSectionTitle: '२ब. दिसणे व आवाज पसंती',
      visualSectionDesc: 'मोठी अक्षरे, उच्च कॉन्ट्रास्ट, स्क्रीन रीडर आणि आवाज मदत निवडा.',
      hearingSectionTitle: '२क. ऐकणे व सोपे वाचन पसंती',
      hearingSectionDesc: 'मजकुरातील घोषणा, ठळक सूचना आणि सोपे क्रमांकित निर्देश.',
      speechRateTitle: 'बोलण्याचा वेग',
      speechRateDesc: 'ऐकण्यासाठी हळू, सामान्य किंवा वेगवान आवाज निवडा.',
      testVoiceBtn: 'आवाज तपासा',
      speechRates: {
        slow: 'हळू व स्पष्ट',
        normal: 'सामान्य',
        fast: 'वेगवान',
      },
      languageSectionTitle: '३. तुमची पसंतीची भाषा',
      languageSectionDesc: 'सर्व स्क्रीन आणि आवाज या भाषेत येतील.',
      resetButton: 'मूळ स्थिती',
      savedBanner: 'जतन केले!',
      resetBanner: 'सेटिंग्ज मूळ स्थितीवर आल्या.',
      lastUpdatedLabel: 'शेवटचे जतन',
      neverUpdated: 'सामान्य सेटिंग्ज सुरू आहेत',
    },
    aiGuidance: {
      observedTitle: 'फोटोमध्ये / प्रश्नात काय दिसले',
      noObservations: 'फोटो जोडलेला नाही.',
      meaningTitle: 'सोप्या शब्दांत अर्थ',
      nextActionTitle: 'आता काय करायचे',
      noNextActions: 'वेगळे काही करण्याची गरज नाही.',
      accessibilityTitle: 'लिफ्ट आणि सोयीची माहिती',
      noAccessibilityNotes: 'विशेष सूचना नाहीत.',
      evidenceTitle: 'ही माहिती कोठून आली',
      confirmationTitle: 'स्थानकावर याची खात्री करा',
      noUnknowns: 'सर्व माहिती स्पष्ट आहे.',
      clarificationTitle: 'कृपया आणखी स्पष्ट फोटो किंवा माहिती द्या',
      staffConfirmationAlert: 'लिफ्ट सुरू आहे का किंवा पुढची गाडी कधी आहे हे कृपया स्थानक कर्मचाऱ्यांना नक्की विचारा.',
      evidenceLabels: {
        VERIFIED: 'अधिकृत नकाशा',
        OBSERVED: 'फोटोत पाहिले',
        UNCONFIRMED: 'कर्मचाऱ्यांना विचारा',
      },
      sourceRefPrefix: 'स्रोत',
      playVoice: 'ऐका',
      stopVoice: 'बंद करा',
      voiceUnavailable: 'या फोनवर या भाषेचा आवाज उपलब्ध नाही. कृपया खालील मजकूर वाचा.',
      metaModelLabel: 'मॉडेल',
      metaLatencyLabel: 'वेळ',
      metaTokensLabel: 'टोकन',
      downgradedNote: 'अपुष्ट माहिती तपासण्यासाठी ठेवण्यात आली',
      traceTitle: 'हे उत्तर कसे तयार झाले',
      tracePreferencesLabel: 'वापरलेली सेटिंग्ज',
      traceToolsLabel: 'तपासलेली माहिती',
      traceNoTools: 'थेट उत्तर दिले.',
      traceUnknownsLabel: 'स्थानकावर विचारण्याची माहिती',
    },
    transit: {
      searchPlaceholder: 'नाव टाइप करून शोधा…',
      searchInputPlaceholder: 'स्थानक शोधा (उदा. वनाझ, स्वारगेट)…',
      noStationsMatch: 'कोणतेही स्थानक सापडले नाही.',
      interchangeBadge: 'येथे गाडी बदला',
      nonOperationalBadge: 'सध्या बंद आहे',
      stopsUnit: 'स्थानके',
      interchangeAt: 'येथे गाडी बदला',
      sameStationBadge: 'तुम्ही त्याच स्थानकावर आहात',
      routeUnavailableTitle: 'येथून प्रवास सुरू करता येत नाही',
      documentedAccessibilityTitle: 'लिफ्ट व रॅम्प माहिती',
      liveConfirmationWarning: 'लिफ्ट सध्या सुरू आहे की नाही हे स्थानकावरील कर्मचाऱ्यांना विचारा.',
      limitationsTitle: 'नकाशा माहिती व मर्यादा',
      dataSourceLabel: 'अधिकृत वेबसाइट',
      verifiedOnLabel: 'तपासणी दिनांक',
      unpopulatedMetricsNote: 'तिकिटाचे दर आणि गाडीची नेमकी वेळ येथे दाखवलेली नाही — कृपया स्थानक फलकावर पहा.',
      skippedNoticePrefix: 'या स्थानकावर गाडी थांबत नाही',
      showAllStops: 'सर्व स्थानकांची नावे पहा',
      hideAllStops: 'नावे लपवा',
      getOnLabel: 'येथे गाडीत बसा',
      getOffLabel: 'येथे उतरा',
      listenRoute: 'रस्ता ऐका',
      stopListen: 'आवाज बंद करा',
      detailsToggle: 'लिफ्ट माहिती व नकाशा स्रोत',
      simpleStepsTitle: 'सोप्या पायऱ्यांनी प्रवास माहिती',
      accessibilityOverviewTitle: 'सुलभता आणि लिफ्ट माहिती',
      stepFreeDocumentedBadge: 'लिफ्ट/रॅम्प नोंद उपलब्ध',
      accessibilityUnavailableBadge: 'सुलभता माहिती उपलब्ध नाही',
      confirmAtStationBadge: 'स्थानकावर थेट खात्री करा',
      confirmedFeaturesLabel: 'नोंदवलेल्या स्थानक सुविधा',
      unavailableAndStaffLabel: 'अनुपलब्ध माहिती व कर्मचारी तपासणी',
    },
    journeyPlannerPage: {
      title: 'मेट्रो रस्ता शोधा',
      subtitle: 'तुम्ही कोठे आहात आणि कोठे जायचे आहे ते निवडा.',
      originLabel: 'कुठून (सुरुवातीचे स्थानक)',
      destinationLabel: 'कोठे जायचे (शेवटचे स्थानक)',
      swapBtn: 'उलट करा',
      calculateBtn: 'माझा रस्ता दाखवा',
      calculatingBtn: 'रस्ता शोधत आहे…',
      startJourneyBtn: 'हा प्रवास जतन करा',
      journeyStartedBanner: 'प्रवास जतन झाला! वर दाखवल्याप्रमाणे प्रवास करा.',
      currentStationSectionTitle: 'तुम्ही सध्या कोठे आहात ते नोंदवा',
      currentStationLabel: 'तुम्ही सध्या कोणत्या स्थानकावर आहात?',
      manualLocationNotice: 'आम्ही तुमचे फोन लोकेशन घेत नाही. गरज असल्यास स्वतः स्थानक निवडा.',
      preferenceSummaryTitle: 'तुमची सोय',
      recoveryLinkCta: 'थांबा चुकला का? मदत घ्या',
      offlineCalculatedNotice:
        'साठवलेल्या मेट्रो माहितीवरून ऑफलाइन मार्ग काढला आहे. ऑफलाइन असताना लिफ्ट व सुलभतेची खात्री मिळत नाही — कृपया स्थानक कर्मचाऱ्यांशी खात्री करा.',
      saveNamedTripBtn: 'ऑफलाइन प्रवास जतन करा',
      savedNamedTripBanner: 'तुमच्या ऑफलाइन प्रवास यादीत जतन झाले.',
    },
    journeyRecoveryPage: {
      title: 'प्रवास दुरुस्ती व मदत (Journey Recovery)',
      subtitle: 'काय अडचण आली आणि तुम्ही कोठे आहात ते सांगा. आम्ही खात्रीशीर पुढील पावले दाखवतो.',
      savedJourneyLabel: 'सक्रिय प्रवास',
      scenarioLabel: '१. काय अडचण आली?',
      scenarios: {
        missed_train: {
          label: 'माझी गाडी सुटली',
          description: 'मी बसण्यापूर्वी गाडी निघून गेली.',
        },
        wrong_train: {
          label: 'चुकीच्या गाडीत बसलो',
          description: 'वेगळ्या मार्ग किंवा गाडीत चढलो.',
        },
        wrong_direction: {
          label: 'विरुद्ध दिशेने जात आहे',
          description: 'चुकीच्या दिशेने प्रवास सुरू आहे.',
        },
        missed_interchange: {
          label: 'गाडी बदलायचे स्थानक सुटले',
          description: 'जिल्हा न्यायालय इंटरचेंज चुकला.',
        },
        missed_stop: {
          label: 'माझा थांबा पुढे गेला',
          description: 'उतरायचे स्थानक मागे राहिले.',
        },
        wrong_station: {
          label: 'चुकीच्या स्थानकावर उतरलो',
          description: 'वेगळ्या स्थानकावर उतरलो आहे.',
        },
        wrong_route: {
          label: 'चुकीचा मार्ग',
          description: 'बरोबर मार्ग हवा आहे.',
        },
        destination_change: {
          label: 'मला शेवटचे स्थानक बदलायचे आहे',
          description: 'आता नवीन ठिकाणी जायचे आहे.',
        },
        platform_confusion: {
          label: 'प्लॅटफॉर्म सापडत नाही',
          description: 'योग्य मार्ग व पाटीची मदत हवी.',
        },
        accessible_alternative: {
          label: 'सुलभ / लिफ्ट पर्याय हवा आहे',
          description: 'पायऱ्यांशिवाय व लिफ्ट प्राधान्याचा रस्ता.',
        },
        disruption: {
          label: 'सेवा अडथळा / गाडी बंद आहे',
          description: 'पर्यायी मार्ग आणि तपासणी सूचना पहा.',
        },
        other: {
          label: 'इतर प्रवास अडचण',
          description: 'दिशा आणि मदत कार्ड लिंक मिळवा.',
        },
      },
      currentStationLabel: '२. तुम्ही सध्या कोणत्या स्थानकावर आहात?',
      destinationLabel: '३. तुम्हाला शेवटी कोठे जायचे आहे?',
      destinationOptionalLabel: '३. कोठे जायचे आहे? (ऐच्छिक)',
      optionalDetailsTitle: 'अतिरिक्त प्रवास माहिती (माहित असल्यास)',
      originalOriginLabel: 'मूळ सुरुवातीचे स्थानक',
      lastKnownStationLabel: 'शेवटचे पाहिलेले स्थानक',
      currentLineLabel: 'सध्याची मेट्रो लाइन (माहित असल्यास)',
      unknownLineOption: 'माहित नाही',
      travelDirectionLabel: 'प्रवासाची दिशा (माहित असल्यास)',
      travelDirectionPlaceholder: 'उदा. स्वारगेट / वनाझकडे',
      customNoteLabel: 'थोडक्यात अडचण (ऐच्छिक)',
      customNotePlaceholder: 'उदा. गेट १ जवळ लिफ्ट बंद वाटते',
      calculateRecoveryBtn: 'पुढचा योग्य रस्ता दाखवा',
      calculatingBtn: 'मार्ग काढत आहे…',
      applyRecoveryBtn: 'हा नवीन प्रवास जतन करा',
      appliedBanner: 'नवीन प्रवास जतन झाला!',
      aiExplanationTitle: 'सोप्या शब्दांत मदत',
      aiUnavailablePrefix: 'प्रमाणित मार्ग वर दाखवला आहे. अतिरिक्त AI संदेश उपलब्ध नाही',
      noRealTimeTrainNote: 'गाडीत बसण्यापूर्वी स्थानक फलक पहा किंवा कर्मचाऱ्यांना विचारा. गाडीची वेळ व प्लॅटफॉर्म अंदाजाने दाखवले जात नाहीत.',
      missingCurrentError: 'कृपया तुम्ही सध्या कोणत्या स्थानकावर आहात ते निवडा.',
      missingDestError: 'कृपया तुम्हाला शेवटी कोठे जायचे आहे ते स्थानक निवडा.',
      backendErrorFallback: 'सर्व्हरशी संपर्क होऊ शकला नाही. प्रवास नियोजक उघडा किंवा जतन केलेला प्रवास पहा.',
      offlineCalculatedNotice:
        'साठवलेल्या पुणे मेट्रो माहितीवरून ऑफलाइन मदत मार्ग दाखवला आहे. इंटरनेटशिवाय थेट गाडीची स्थिती तपासता येत नाही.',
      openPlannerFallbackBtn: 'प्रवास नियोजक उघडा',
      statusLabels: {
        route_calculated: 'मार्ग तयार झाला',
        passenger_information_needed: 'प्रवासी माहिती आवश्यक',
        information_unavailable: 'माहिती उपलब्ध नाही',
        staff_confirmation_recommended: 'कर्मचारी खात्री शिफारस',
      },
      readAloudBtn: 'सूचना ऐका',
      situationCurrentLabel: 'सध्याचे स्थानक',
      situationDestLabel: 'इच्छित स्थानक',
      notSetText: 'अद्याप निवडले नाही',
      comparisonLabel: 'मार्ग तुलना',
      originalWasPrefix: 'मूळ प्रवास होता',
      verifiedFactsTitle: 'प्रमाणित स्थानक व मार्ग माहिती',
      staffNotesTitle: 'स्थानकावर खात्री आवश्यक',
      changeDestBtn: 'स्थानक बदला',
      recalculateBtn: 'पुन्हा काढा',
      returnOriginalBtn: 'मूळ प्रवासावर परत जा',
      askAiBtn: 'AI मदतनीसाला विचारा',
      reportProblemBtn: 'अडचण नोंदवा',
    },
    visualNavigatorPage: {
      headerBadge: 'AI व्हिज्युअल नेव्हिगेटर',
      title: 'पाटीचा फोटो वाचा',
      subtitle: 'स्थानकावरील पाटी, नकाशा किंवा लिफ्ट चिन्हाचा फोटो काढा. आम्ही सोप्या मराठीत अर्थ सांगू.',
      privacyNote: 'तुमचा फोटो फक्त मेमरीमध्ये तपासला जातो आणि साठवला जात नाही.',
      capturePhotoBtn: 'फोटो काढा (कॅमेरा)',
      uploadImageBtn: 'फोनमधून फोटो निवडा',
      replaceImageBtn: 'दुसरा फोटो काढा',
      removeImageBtn: 'फोटो काढा',
      supportedFormatsHint: 'वरील बटण दाबून स्पष्ट फोटो निवडा (JPEG, PNG, WebP कमाल 4 MB).',
      previewAlt: 'तुमचा फोटो',
      compressedInfo: 'फोटो तयार आहे',
      journeyStageLabel: 'तुम्ही कोठे आहात? (ऐच्छिक)',
      currentStationLabel: 'स्थानकाचे नाव (ऐच्छिक)',
      currentStationPlaceholder: 'उदा. शिवाजीनगर',
      questionLabel: 'प्रश्न विचारा (ऐच्छिक)',
      questionPlaceholder: 'उदा. लिफ्ट कोणत्या बाजूला आहे?',
      quickQuestionsLabel: 'पटकन प्रश्न निवडा:',
      quickQuestions: [
        'लिफ्ट शोधा',
        'प्लॅटफॉर्म ओळखा',
        'ही पाटी समजावून सांगा',
        'बाहेर जाण्याचा मार्ग शोधा',
      ],
      analyzeBtn: 'मला ही पाटी समजावून सांगा',
      analyzingBtn: 'फोटो वाचत आहे…',
      analyzingDetailStatus: 'पाटीवरील मजकूर, दिशा बाण आणि स्थानक सुविधा तपासत आहे…',
      cancelBtn: 'थांबवा',
      retryBtn: 'पुन्हा प्रयत्न करा',
      followUpTitle: 'या फोटोबद्दल आणखी विचारा',
      followUpPlaceholder: 'उदा. आणखी सोप्या शब्दांत सांगा',
      followUpBtn: 'विचारा',
      unconfiguredNotice: 'या संगणकावर स्मार्ट मदतनीस की अद्याप सेट केलेली नाही.',
      noImageSelectedError: 'कृपया आधी फोटो काढा किंवा निवडा.',
      cancelledMessage: 'थांबवले.',
      clientQualityTitle: 'फोटो अस्पष्ट वाटतो — पाठवण्यापूर्वी खात्री करा',
      clientQualityIssues: {
        very_dark: 'खूप अंधुक / काळा फोटो',
        low_light: 'कमी प्रकाश असलेला फोटो',
        overexposed: 'जास्त चमक / पांढरट फोटो',
        blurry: 'फोटो धूसर / हललेला वाटतो',
        low_detail: 'अस्पष्ट किंवा कापलेला भाग',
      },
      clientQualityTips: 'सूचना: पाटीजवळ जा, हात स्थिर ठेवा, पुरेसा उजेड ठेवा आणि पूर्ण पाटीचा फोटो काढा.',
      offlineReason:
        'फोटोतील पाटी वाचण्यासाठी व AI विश्लेषणासाठी इंटरनेट आवश्यक आहे. तुम्ही अजूनही सेव्ह केलेला प्रवास आणि स्थानक माहिती पाहू शकता.',
      lastSavedSummaryTitle: 'शेवटचा सेव्ह केलेला पाटी मार्गदर्शन सारांश (ऑफलाइन संदर्भ)',
      listenExplanationBtn: 'स्पष्टीकरण ऐका',
      listenTranslationBtn: 'पाटीचे भाषांतर ऐका',
      qualityWarningTitle: 'फोटो स्पष्टता तपासणी',
      whatISeeTitle: 'फोटोत काय दिसते',
      textDetectedTitle: 'ओळखलेला मजकूर (OCR)',
      detectedLangLabel: 'ओळखलेली भाषा',
      ocrUncertainBadge: 'अस्पष्ट मजकूर',
      signsIdentifiedTitle: 'ओळखलेल्या पाट्या',
      directionInfoTitle: 'दिशादर्शक बाण माहिती',
      arrowCautionNote: 'बाण पाटीवरील दिशा दाखवतो; जाण्यापूर्वी मार्ग निश्चित करा.',
      platformInfoTitle: 'प्लॅटफॉर्म व मेट्रो लाइन माहिती',
      facilitiesTitle: 'दिसलेल्या सुविधा',
      facilityStatusLabels: {
        visually_observed: 'फोटोत दिसले',
        verified_station_data: 'प्रमाणित स्थानक डेटा',
        not_confirmed: 'खात्री नाही',
      },
    },
    assistantPage: {
      badge: 'एजेंटिक मल्टीमोडल मदतनीस',
      title: 'MetroMitra ला विचारा',
      subtitle: 'खालील तयार प्रश्नावर दाबा, बोला, किंवा स्थानकाचा फोटो अथवा घोषणा ऑडिओ जोडा.',
      contextBannerTitle: 'तुमची सेटिंग्ज',
      journeyStageLabel: 'तुम्ही कोठे आहात?',
      currentStationLabel: 'स्थानकाचे नाव (ऐच्छिक)',
      currentStationPlaceholder: 'उदा. जिल्हा न्यायालय',
      attachImageBtn: 'फोटो जोडा',
      attachAudioBtn: 'ऑडिओ जोडा',
      removeAttachmentBtn: 'काढा',
      messageLabel: 'तुमचा प्रश्न येथे लिहा',
      messagePlaceholder: 'उदा. वनाझ ते स्वारगेट कसे जायचे?',
      sendBtn: 'विचारा',
      sendingBtn: 'उत्तर शोधत आहे…',
      activeStatusMessage: 'तुमची विनंती समजून घेऊन प्रमाणित मेट्रो साधने तपासत आहे…',
      cancelBtn: 'थांबवा',
      retryBtn: 'पुन्हा प्रयत्न करा',
      resetConversationBtn: 'नवीन संवाद सुरू करा',
      emptyStateTitle: 'सुरू करण्यासाठी एका प्रश्नावर दाबा',
      emptyStateBody: 'तुम्ही मराठी, हिंदी किंवा इंग्रजीमध्ये लिहू शकता, बोलू शकता किंवा फोटो/ऑडिओ जोडू शकता.',
      unconfiguredNotice: 'या संगणकावर स्मार्ट मदतनीस की अद्याप सेट केलेली नाही.',
      youLabel: 'तुम्ही',
      assistantLabel: 'MetroMitra मदतनीस',
      cancelledMessage: 'थांबवले.',
      understoodLabel: 'समजलेली विनंती',
      fallbackNotice: 'AI सेवा तात्पुरती व्यस्त होती; खाली प्रमाणित मेट्रो मार्ग माहिती दाखवली आहे.',
      alternativeProviderNotice: 'AI मदतनीस तात्पुरती पर्यायी सेवा वापरत आहे.',
      toolsExecutedTitle: 'वापरलेली प्रमाणित साधने',
      saveTripBtn: 'हा प्रवास जतन करा',
      tripSavedBanner: 'प्रवास तुमच्या सक्रिय प्रवासात जतन झाला!',
      openStaffCardLink: 'कर्मचारी मदत कार्ड उघडा',
      staffCardTitle: 'बहुभाषिक कर्मचारी मदत कार्ड',
      announcementTitle: 'घोषणा भाषांतर',
      decisionTraceTitle: 'एजंट निर्णय प्रक्रिया व प्रमाणित पुरावे',
      verifiedInfoLabel: 'प्रमाणित माहिती',
      unavailableInfoLabel: 'पुष्टी आवश्यक / अनुपलब्ध',
      prefsAppliedLabel: 'लागू केलेल्या पसंती',
      openPlannerFallback: 'प्रवास नियोजक उघडा',
      openRecoveryFallback: 'प्रवास पुनर्प्राप्ती उघडा',
    },
    upcomingPage: {
      badge: 'लवकरच येत आहे',
      unavailableNoticeTitle: 'अद्याप सुरू झालेले नाही',
      unavailableNoticeBody: 'ही सुविधा लवकरच सुरू होईल. आम्ही कोणतेही खोटे उत्तर दाखवत नाही.',
      plannedCapabilitiesTitle: 'लवकरच काय मिळेल',
      dependenciesTitle: 'सज्जता',
      geminiDependencyLabel: 'स्मार्ट मदतनीस',
      transitDependencyLabel: 'मेट्रो नकाशा',
      personalizedContextLabel: 'तुमची सोय',
      personalizedContextReady: 'जतन आणि तयार',
      backHomeCta: 'मुख्यपृष्ठावर जा',
      customizePrefsCta: 'सेटिंग्ज बदला',
      features: {
        announcementInterpreter: {
          title: 'स्थानक घोषणा ऐका व वाचा',
          subtitle: 'स्थानकावरील माईकच्या घोषणा तुमच्या भाषेत स्पष्ट वाचा.',
          summary: 'स्थानकावरील आवाजातील घोषणा सोप्या वाचनीय शब्दांत दाखवेल.',
          plannedItems: [
            'स्थानकावरील घोषणा रेकॉर्ड करणे',
            'मराठी, हिंदी किंवा इंग्रजीमध्ये सोपा अर्थ',
            'प्लॅटफॉर्म बदलल्यास स्पष्ट सूचना',
          ],
        },
        smartAssistanceCard: {
          title: 'कर्मचारी मदत कार्ड',
          subtitle: 'स्थानक कर्मचाऱ्यांना दाखवण्यासाठी मोठ्या अक्षरांचे मदत कार्ड.',
          summary: 'तुम्हाला कोठे जायचे आणि लिफ्टची मदत हवी हे स्पष्टपणे दाखवते.',
          plannedItems: [
            'स्थानिक भाषांमध्ये मोठे दृश्य कार्ड',
            'इंटरनेट नसतानाही दाखवता येईल',
            'फक्त तुम्ही निवडलेली माहितीच दिसेल',
          ],
        },
        issueReporting: {
          title: 'बंद लिफ्ट किंवा पाटीची तक्रार',
          subtitle: 'लिफ्ट बंद असल्यास किंवा पाटी नसल्यास नोंदवा.',
          summary: 'बंद लिफ्ट किंवा अडथळ्यांची माहिती नोंदवण्यास मदत करेल.',
          plannedItems: [
            'लिफ्ट, रॅम्प किंवा पाटीची अडचण निवडा',
            'फोटो जोडता येईल',
            'खोट्या तक्रार क्रमांकाशिवाय स्पष्ट नोंद',
          ],
        },
      },
    },
    aboutPage: {
      title: 'सुरक्षितता व अ‍ॅप माहिती',
      subtitle: 'MetroMitra AI — प्रत्येक प्रवाशासाठी सोपी व खरी पुणे मेट्रो मदत.',
      missionTitle: 'हे अ‍ॅप का बनवले',
      missionBody:
        'पहिल्यांदा मेट्रो वापरणारे, वडीलधारी मंडळी, विद्यार्थी आणि पाहुणे — कोणालाही मराठी, हिंदी किंवा इंग्रजीमध्ये सहज प्रवास करता यावा म्हणून हे अ‍ॅप बनवले आहे.',
      audienceTitle: 'सर्वांसाठी उपयुक्त',
      audienceItems: [
        'नवीन प्रवासी ज्यांना मोठ्या स्थानकावर दिशा समजणे कठीण जाते',
        'वडीलधारी मंडळी ज्यांना मोठी अक्षरे, आवाज व लिफ्ट हवी असते',
        'मराठी, हिंदी किंवा इंग्रजी बोलणारे विद्यार्थी व रोजचे प्रवासी',
        'व्हीलचेअर वापरणारे प्रवासी ज्यांना पायऱ्यांशिवाय रस्ता हवा असतो',
      ],
      principlesTitle: 'आमची सुरक्षिततेची हमी',
      principles: [
        {
          title: 'खोटे वेळापत्रक किंवा अंदाज नाही',
          body: 'रस्ते अधिकृत पुणे मेट्रो यादीवर आधारित आहेत. फोटो अंधुक असल्यास किंवा लिफ्टची स्थिती माहित नसल्यास आम्ही कर्मचाऱ्यांना विचारण्यास सांगतो.',
        },
        {
          title: 'तुमची गोपनीयता सुरक्षित',
          body: 'लॉगिनची गरज नाही, GPS ट्रॅकिंग नाही आणि फोटो वाचल्यावर जतन केले जात नाहीत.',
        },
        {
          title: 'तुमची निवड तुमच्या हातात',
          body: 'आम्ही फोटोवरून कधीही कोणाच्याही अडचणीचा अंदाज लावत नाही.',
        },
        {
          title: 'तुमच्या भाषेत आवाज मदत',
          body: 'मराठी, हिंदी आणि इंग्रजीमध्ये ऐका बटणामुळे वाचता न येणाऱ्यांनाही मदत होते.',
        },
      ],
      architectureTitle: 'तांत्रिक माहिती (परीक्षकांसाठी)',
      architectureItems: [
        { label: 'फ्रंटएंड', value: 'React 19, Vite, TypeScript, Tailwind CSS, Browser SpeechSynthesis' },
        { label: 'बॅकएंड', value: 'Node.js, Express, TypeScript, Deterministic Dijkstra Route Engine' },
        { label: 'AI प्रणाली', value: 'Google Gen AI SDK (@google/genai) + Native Function Calling + Evidence Validator' },
        { label: 'मेट्रो डेटा', value: 'पुणे मेट्रो पर्पल व अ‍ॅक्वा लाइन (punemetrorail.org)' },
      ],
    },
    common: {
      on: 'सुरू',
      off: 'बंद',
      required: 'आवश्यक',
      notRequired: 'गरज नाही',
      available: 'तयार',
      pending: 'लवकरच',
    },
    audioPage: {
      title: 'मेट्रो घोषणा ऐका आणि समजून घ्या',
      subtitle: 'स्टेशनवरील घोषणा रेकॉर्ड करा किंवा ऑडिओ निवडा आणि तुमच्या भाषेत अर्थ पहा.',
      privacyNote: 'रेकॉर्डिंग ४५ सेकंदांत आपोआप थांबते आणि कायमचे जतन केले जात नाही.',
      recordBtn: 'घोषणा रेकॉर्ड करा',
      stopRecordBtn: 'रेकॉर्डिंग थांबवा',
      uploadAudioBtn: 'ऑडिओ फाइल निवडा',
      removeAudioBtn: 'ऑडिओ काढा',
      supportedFormatsHint: 'WEBM, MP3, WAV, OGG, M4A, AAC, MP4 किंवा FLAC (कमाल 4 MB).',
      previewLabel: 'निवडलेला किंवा रेकॉर्ड केलेला ऑडिओ',
      questionLabel: 'प्रश्न (ऐच्छिक)',
      questionPlaceholder: 'उदा. कोणत्या प्लॅटफॉर्मवर थांबावे?',
      analyzeBtn: 'घोषणा समजून घ्या',
      analyzingBtn: 'ऐकत आहे...',
      micUnsupportedError: 'या ब्राउझरमध्ये मायक्रोफोन रेकॉर्डिंग उपलब्ध नाही. कृपया ऑडिओ फाइल निवडा.',
      micDeniedError: 'मायक्रोफोन परवानगी नाकारली आहे. परवानगी द्या किंवा ऑडिओ फाइल अपलोड करा.',
      micNotFoundError: 'मायक्रोफोन सापडला नाही. कृपया ऑडिओ फाइल निवडा.',
      processingError: 'हा ऑडिओ वाचता आला नाही. कृपया पुन्हा प्रयत्न करा.',
      noAudioError: 'कृपया आधी घोषणा रेकॉर्ड करा किंवा ऑडिओ फाइल निवडा.',
      offlineReason:
        'घोषणा समजून घेण्यासाठी इंटरनेट आवश्यक आहे. तुम्ही अजूनही सेव्ह केलेला प्रवास आणि स्थानक माहिती पाहू शकता.',
      lastSavedSummaryTitle: 'शेवटचा सेव्ह केलेला घोषणा सारांश (ऑफलाइन संदर्भ)',
      cancelledMessage: 'ऑडिओ तपासणी रद्द केली आहे.',
      clarityLabels: {
        clear: 'स्पष्ट आवाज',
        partially_unclear: 'अर्धवट अस्पष्ट — खात्री करा',
        unclear: 'अस्पष्ट आवाज — कर्मचाऱ्यांना विचारा',
      },
      heardLanguageLabel: 'ऐकलेली भाषा',
      unclearWarningTitle: 'कृपया स्टेशन कर्मचाऱ्यांकडून खात्री करा',
      transcriptTitle: 'काय ऐकू आले',
      translationTitle: 'तुमच्या भाषेत अर्थ',
      nextActionTitle: 'पुढे काय करावे',
      needsConfirmationTitle: 'अस्पष्ट किंवा खात्री न झालेली माहिती',
      visualAlertBanner: 'दृश्यात्मक सूचना: घोषणा खाली मोठ्या अक्षरांत दिली आहे — स्थानकावरील फलक नक्की तपासा.',
    },
    assistanceCardPage: {
      title: 'कर्मचाऱ्यांना दाखवायचे मदत कार्ड',
      subtitle: 'मेट्रो कर्मचाऱ्यांना दाखवण्यासाठी मराठी, हिंदी आणि इंग्रजीमध्ये मोठे कार्ड तयार करा.',
      privacyNote: 'तुम्ही निवडलेले मुद्देच कार्डवर लिहिले जातात. कोणतीही अतिरिक्त माहिती जोडली जात नाही.',
      selectNeedsTitle: 'तुम्हाला कोणती मदत हवी आहे ते निवडा:',
      needs: {
        finding_lift: 'लिफ्ट (एलिव्हेटर) शोधायची आहे',
        avoid_stairs: 'पायऱ्या टाळायच्या आहेत',
        finding_platform: 'योग्य प्लॅटफॉर्म शोधायचा आहे',
        ticket_instructions: 'तिकीट किंवा गेटची माहिती समजून घ्यायची आहे',
        finding_staff: 'मदतीसाठी कर्मचारी शोधायचे आहेत',
        accessible_navigation: 'अडथळ्यांशिवाय सोपा रस्ता हवा आहे',
        language_barrier: 'मराठी / हिंदी / इंग्रजी भाषेची मदत हवी आहे',
      },
      customNoteLabel: 'अधिक माहिती (ऐच्छिक)',
      customNotePlaceholder: 'उदा. पुणे रेल्वे स्टेशन प्लॅटफॉर्मकडे जायचे आहे',
      generateBtn: 'मदत कार्ड तयार करा',
      generatingBtn: 'कार्ड तयार होत आहे...',
      emptySelectionError: 'कृपया किमान एक मदत पर्याय निवडा किंवा थोडक्यात लिहा.',
      fullscreenBtn: 'पूर्ण स्क्रीनवर पहा',
      exitFullscreenBtn: 'पूर्ण स्क्रीन बंद करा',
      copyBtn: 'मजकूर कॉपी करा',
      copiedBtn: 'कॉपी झाले!',
      readAloudBtn: 'मोठ्याने वाचा',
      shareBtn: 'शेअर करा',
      downloadBtn: 'टेक्स्ट सेव्ह करा',
      printBtn: 'प्रिंट करा',
      cardBannerLabel: 'प्रवासी मदत कार्ड',
    },
    issueReportPage: {
      title: 'स्टेशनवरील अडचण नोंदवा',
      subtitle: 'अडलेला रस्ता, तुटलेला फलक किंवा बंद रॅम्पचा फोटो काढून मसुदा तयार करा.',
      draftOnlyNotice: 'हा मसुदा फक्त तुमच्या पाहण्यासाठी आहे. अधिकृत तक्रार क्रमांक आपोआप तयार केला जात नाही.',
      categoryLabel: 'कोणती अडचण दिसली?',
      categories: {
        obstructed_passage: 'रस्त्यात अडथळा',
        damaged_signage: 'तुटलेला किंवा नसलेला फलक',
        accessibility_barrier: 'प्रवासात अडथळा',
        blocked_ramp: 'रॅम्प बंद आहे',
        unclear_passenger_info: 'गोंधळणारी सूचना',
        other_infrastructure: 'इतर स्टेशन समस्या',
      },
      stationLabel: 'स्थानक निश्चित करा',
      stationPlaceholder: 'स्थानक निवडा',
      descriptionLabel: 'थोडक्यात माहिती (ऐच्छिक)',
      descriptionPlaceholder: 'उदा. गेट २ जवळ रॅम्पसमोर सामान ठेवले आहे',
      generateBtn: 'तक्रार मसुदा तयार करा',
      generatingBtn: 'मसुदा तयार होत आहे...',
      noImageError: 'कृपया आधी फोटो काढा किंवा अपलोड करा.',
      noStationError: 'कृपया आधी स्थानक निवडा.',
      draftBadge: 'मसुदा — आपोआप पाठवला जाणार नाही',
      observedTitle: 'फोटोत दिसलेले',
      impactTitle: 'प्रवाशांवर होणारा परिणाम',
      summaryTitle: 'मसुदा सारांश',
      correctiveActionTitle: 'सुचवलेली तपासणी / उपाय',
      unconfirmedTitle: 'न दिसलेली / खात्री नसलेली माहिती',
      reviewConfirmLabel: 'कॉपी किंवा शेअर करण्यापूर्वी मी हा मसुदा, स्थानक आणि फोटोतील माहिती तपासली आहे.',
    },
    offlineCard: {
      title: 'ऑफलाइन सेव्ह केलेला प्रवास',
      staleNoticeBadge: 'ऑफलाइन साठवलेली माहिती',
      savedAtLabel: 'सेव्ह वेळ',
      accessibilityLabel: 'सेव्ह केलेल्या सुविधा टिपा',
      retryConnectionBtn: 'पुन्हा कनेक्ट करा',
      emptyTitle: 'अजून कोणताही प्रवास सेव्ह नाही',
      emptyBody: 'इंटरनेट असताना किंवा साठवलेल्या स्थानकांवरून मार्ग शोधा आणि ऑफलाइन पाहण्यासाठी सेव्ह करा.',
      aiOfflineDisabledNote:
        'AI मदतनीस, फोटो OCR, ऑडिओ विश्लेषण आणि थेट सूचनांसाठी इंटरनेट लागते. सेव्ह प्रवास व स्थानक माहिती ऑफलाइन चालते.',
      viewSavedJourneyCta: 'सेव्ह केलेला ऑफलाइन प्रवास पहा',
      statusBanner: {
        online: 'ऑनलाइन',
        weak: 'कमी इंटरनेट वेग — ऑफलाइन मदत तयार आहे',
        offline: 'ऑफलाइन मोड — साठवलेली मेट्रो माहिती दाखवत आहे',
        reconnecting: 'इंटरनेट पुन्हा आले — माहिती ताजी होत आहे…',
        cachedDataBadge: 'साठवलेल्या माहितीवरून ऑफलाइन मोजलेला मार्ग',
        datasetOutdatedBadge: 'साठवलेली माहिती जुनी असू शकते — ऑनलाइन झाल्यावर ताजी करा',
        updatedToast: 'स्थानक माहिती ताजी झाली',
        syncErrorToast: 'स्थानक माहिती ताजी झाली नाही — साठवलेली प्रत वापरत आहे',
        quotaWarningToast: 'डिव्हाइस स्टोरेज भरत आले आहे — जुना डेटा सेव्ह न होऊ शकतो',
        lastUpdatedPrefix: 'शेवटचे अपडेट',
        swUpdateReady: 'अॅप अपडेट तयार आहे',
        swUpdateBtn: 'अॅप अपडेट करा',
        retrySyncBtn: 'पुन्हा प्रयत्न / सिंक',
        syncingBtn: 'ताजी करत आहे…',
      },
      savedTripsTitle: 'सेव्ह केलेले प्रवास (ऑफलाइन उपलब्ध)',
      saveCurrentTripBtn: 'हा प्रवास ऑफलाइन सेव्ह करा',
      tripNamePlaceholder: 'प्रवासाला नाव द्या (ऐच्छिक)',
      renameBtn: 'नाव बदला',
      saveNameBtn: 'सेव्ह करा',
      cancelBtn: 'रद्द करा',
      deleteBtn: 'हटवा',
      openOfflineBtn: 'रस्ता पहा',
      recalculateOfflineBtn: 'ऑफलाइन पुन्हा काढा',
      recalculatedNotice: 'साठवलेल्या पुणे मेट्रो माहितीवरून पुन्हा रस्ता काढला.',
      availabilityTitle: 'ऑफलाइन चालणारे vs इंटरनेट लागणारे भाग',
      worksOfflineList: [
        'सेव्ह प्रवास, नाव बदलणे व ऑफलाइन रस्ता शोधणे',
        'साठवलेली पुणे मेट्रो स्थानके व मार्ग सूची',
        'कर्मचारी मदत कार्ड (Smart Assistance Card)',
        'स्थानकातील अंतर्गत दिशा मार्गदर्शक',
      ],
      requiresInternetList: [
        'थेट Gemini AI मदतनीस व प्रश्नोत्तरे',
        'कॅमेरा / फोटो पाटी OCR विश्लेषण',
        'स्थानकातील ऑडिओ घोषणा विश्लेषण',
        'थेट गाडी विलंब व लिफ्ट सुरू असण्याची स्थिती',
      ],
      offlineDataStatusLabel: 'ऑफलाइन मेट्रो माहिती',
      freshnessLabels: {
        fresh: 'ताजी माहिती',
        cached: 'साठवलेली माहिती',
        outdated: 'जुनी माहिती',
        unavailable: 'माहिती साठवलेली नाही',
      },
    },
    lastMile: {
      title: 'उतरल्यानंतर पुढील रस्ता',
      honestyNote: 'उतरण्याचे स्थानक Google Maps मध्ये उघडेल. बस किंवा चालण्याचे भाडे/वेळ येथे साठवलेले नाहीत.',
      openGoogleMapsBtn: 'Google Maps मध्ये उघडा',
    },
    voiceSearch: {
      speakTripBtn: 'बोलून शोधा',
      stopListeningBtn: 'ऐकत आहे... थांबवा',
      speakOriginAria: 'सुरुवातीचे स्थानक बोला',
      speakDestinationAria: 'शेवटचे स्थानक बोला',
      speakStationBtn: 'बोला',
      listeningPrompt: 'दोन्ही स्थानके बोला, उदा. "वनाझ ते स्वारगेट" किंवा "पिंपरी ते शिवाजीनगर"...',
      listeningSinglePrompt: 'स्थानकाचे नाव स्पष्ट बोला...',
      heardPrefix: 'ऐकले',
      matchedTripMsg: 'सापडलेला प्रवास',
      matchedStationMsg: 'निवडलेले स्थानक',
      noMatchError: 'बोललेल्यातून पुणे मेट्रो स्थानक ओळखता आले नाही. कृपया पुन्हा बोला किंवा यादीतून निवडा.',
      micDeniedError: 'मायक्रोफोन परवानगी नाकारली आहे. ब्राउझर सेटिंग्जमध्ये परवानगी द्या किंवा यादीतून निवडा.',
      unsupportedError: 'या ब्राउझरमध्ये व्हॉइस सर्च उपलब्ध नाही. कृपया Chrome, Edge वापरा किंवा यादीतून निवडा.',
    },
    cameraModal: {
      title: 'कॅमेरा फोटो',
      startingCamera: 'कॅमेरा सुरू होत आहे...',
      captureBtn: 'फोटो काढा',
      retakeBtn: 'पुन्हा फोटो काढा',
      usePhotoBtn: 'हा फोटो वापरा',
      galleryBtn: 'गॅलरी',
      switchCameraBtn: 'कॅमेरा बदला',
      useFileFallbackBtn: 'फोनमधून फोटो निवडा',
      closeBtn: 'बंद करा',
      permissionDeniedError: 'कॅमेरा परवानगी नाकारली आहे. कृपया परवानगी द्या किंवा फोनमधून फोटो निवडा.',
      noCameraError: 'या डिव्हाइसवर कॅमेरा सापडला नाही. कृपया फोनमधून फोटो निवडा.',
      unsupportedError: 'या ब्राउझरमध्ये थेट कॅमेरा उपलब्ध नाही. कृपया फोनमधून फोटो निवडा.',
    },
    indoorPage: {
      badge: 'स्थानक अंतर्गत मार्गदर्शन',
      title: 'स्थानकातील अंतर्गत रस्ता',
      subtitle: 'लिफ्ट, रॅम्प, सुविधा आणि प्रमाणित अंतर्गत मार्ग पहा.',
      honestyNotice: 'फक्त प्रमाणित माहिती दाखवली जाते. नकाशा किंवा अंतर कधीही अंदाजाने दाखवले जात नाही.',
      operationalBadge: 'प्रवाशांसाठी सुरू',
      selectStationLabel: 'पुणे मेट्रो स्थानक निवडा',
      selectStationPlaceholder: '-- स्थानक निवडा --',
      preferencesActiveNote: 'तुमच्या सोयीची सेटिंग्ज लागू आहेत',
      nonOperationalWarning: 'हे स्थानक सध्या बंद आहे. अंतर्गत मार्गदर्शन उपलब्ध नाही.',
      startLocationLabel: 'सुरुवातीचे ठिकाण',
      destLocationLabel: 'स्थानकातील शेवटचे ठिकाण',
      calculateRouteBtn: 'अंतर्गत मार्ग दाखवा',
      loadErrorFallback: 'स्थानकाची अंतर्गत माहिती लोड करता आली नाही.',
      mapUnavailableBadge: 'प्रमाणित नकाशा उपलब्ध नाही',
      mapUnavailableTitle: 'या स्थानकाचा प्रमाणित अंतर्गत नकाशा अद्याप उपलब्ध नाही',
      mapUnavailableBody: 'या स्थानकाचे मजल्याचे नकाशे, गेट आणि प्लॅटफॉर्मची अचूक माहिती अद्याप जोडलेली नाही. कृपया फोटो पाटी वाचा किंवा कर्मचारी मदत कार्ड वापरा.',
      zoomInLabel: 'मोठे करा',
      zoomOutLabel: 'लहान करा',
      resetZoomLabel: 'मूळ आकार',
      noCoordinatesOnFloor: 'नकाशावर दाखवण्यासाठी अचूक बिंदू उपलब्ध नाहीत.',
      legendStart: 'सुरुवात',
      legendDestination: 'लक्ष्य',
      stepFreeBadge: 'पायऱ्यांशिवाय मार्ग प्रमाणित',
      mayIncludeStairsBadge: 'पायऱ्या असू शकतात',
      distanceUnverified: 'अंतर उपलब्ध नाही',
      readAllBtn: 'सर्व सूचना ऐका',
      stepWord: 'पायरी',
      prevStepBtn: 'मागील पायरी',
      nextStepBtn: 'पुढील पायरी',
      restartBtn: 'पुन्हा सुरू करा',
      aiAssistTitle: 'हा मार्ग सोप्या भाषेत विचारा (AI)',
      aiAssistPlaceholder: 'उदा. सोप्या मराठीत समजावून सांगा',
      aiAssistBtn: 'AI मदत घ्या',
      facilitiesTitle: 'स्थानकातील नोंदवलेल्या सुविधा',
      liveLiftWarning: 'लिफ्ट सध्या सुरू आहे की नाही याची कृपया स्थानक कर्मचाऱ्यांकडून खात्री करा.',
      facilityDocumented: 'नोंदवलेले',
      facilityUnavailable: 'उपलब्ध / खात्री नाही',
      qrSectionTitle: 'QR कोडद्वारे सुरुवात (तयारी स्थिती)',
      qrHonestyNotice: 'स्थानकावरील प्रमाणित QR स्टिकर्स व स्कॅनर जोडल्यावर थेट स्कॅन सुरू होईल. खाली QR मजकूर तपासू शकता.',
      qrValidateBtn: 'QR तपासा',
      qrResolvedPrefix: 'QR जुळले',
    },
    quickToolbar: {
      toolbarLabel: 'सुलभता जलद बटणे',
      toggleBtn: 'सुलभता साधने',
      readAloudBtn: 'वाचून ऐकवा',
      pauseBtn: 'थांबवा',
      resumeBtn: 'पुढे ऐका',
      repeatBtn: 'पुन्हा ऐका',
      largeTextBtn: 'मोठी अक्षरे',
      largeTextShort: 'मोठी अक्षरे',
      highContrastBtn: 'उच्च कॉन्ट्रास्ट',
      highContrastShort: 'कॉन्ट्रास्ट',
      simpleModeBtn: 'सोपे शब्द',
      simpleModeShort: 'सोपे शब्द',
      visualGuidanceBtn: 'फोटो पाटी मदतनीस',
    },
    emergencyPage: {
      badge: 'आपत्कालीन व तातडीची सुरक्षा',
      title: 'आपत्कालीन मदत (Emergency Help)',
      subtitle: 'मेट्रो स्थानकातील तातडीच्या परिस्थितीत स्पष्ट सुरक्षा पावले आणि अधिकृत संपर्क.',
      topBannerUrgent: 'जीवाला धोका, वैद्यकीय आणीबाणी किंवा आग असल्यास तात्काळ ११२ वर कॉल करा किंवा जवळच्या मेट्रो कर्मचाऱ्यांना कळवा.',
      contactsTitle: 'प्रमाणित आपत्कालीन संपर्क व कर्मचारी मदत',
      callBtnPrefix: 'कॉल करा',
      confirmCallTitle: 'कॉल करण्याची खात्री करा',
      confirmCallBody: 'राष्ट्रीय आपत्कालीन क्रमांक ११२ (पोलीस, अग्निशमन, रुग्णवाहिका) वर कॉल करण्यासाठी फोन डायलर उघडायचा का?',
      confirmCallProceedBtn: 'होय, ११२ वर कॉल करा',
      cancelBtn: 'रद्द करा',
      unverifiedPhoneLabel: 'थेट फोन नंबर येथे उपलब्ध नाही — जवळच्या मेट्रो कर्मचाऱ्यांशी बोला',
      categoriesTitle: 'सध्या काय झाले आहे?',
      selectCategoryBtn: 'मदत पावले पहा',
      categories: {
        medical_help: {
          label: 'वैद्यकीय मदत',
          description: 'वैद्यकीय आणीबाणी, अस्वस्थ वाटणे किंवा पडून दुखापत होणे.',
        },
        personal_safety: {
          label: 'वैयक्तिक सुरक्षा',
          description: 'त्रास देणे, धमकी किंवा असुरक्षित वाटणे.',
        },
        lost_child: {
          label: 'हरवलेले मूल / व्यक्ती',
          description: 'स्थानकात मूल किंवा कुटुंबीय वेगळे होणे.',
        },
        lost_belongings: {
          label: 'हरवलेले सामान',
          description: 'बॅग, पाकीट, फोन किंवा इतर वस्तू हरवणे.',
        },
        fire_smoke: {
          label: 'आग किंवा धूर',
          description: 'धूर, आग, जळण्याचा वास किंवा बाहेर पडण्याची सूचना.',
        },
        suspicious_item: {
          label: 'संशयास्पद वस्तू',
          description: 'बेवारस बॅग, पिशवी किंवा संशयास्पद हालचाल.',
        },
        accessibility_assistance: {
          label: 'सुलभता / व्हीलचेअर मदत',
          description: 'तातडीची व्हीलचेअर मदत किंवा लिफ्टमध्ये अडकणे.',
        },
        other_emergency: {
          label: 'इतर आणीबाणी',
          description: 'मेट्रोमधील इतर कोणतीही तातडीची सुरक्षा समस्या.',
        },
      },
      medicalSubLabel: 'नेमकी स्थिती निवडा:',
      situations: {
        medical_emergency: { label: 'वैद्यकीय आणीबाणी' },
        feeling_unwell: { label: 'अस्वस्थ वाटत आहे' },
        injury_fall: { label: 'पडणे / दुखापत' },
        lost_child: { label: 'हरवलेले मूल / व्यक्ती' },
        lost_belongings: { label: 'हरवलेले सामान' },
        personal_safety: { label: 'वैयक्तिक सुरक्षा / त्रास' },
        fire_smoke: { label: 'आग किंवा धूर' },
        suspicious_item: { label: 'संशयास्पद / बेवारस वस्तू' },
        accessibility_emergency: { label: 'सुलभता आणीबाणी' },
        other_emergency: { label: 'इतर तातडीची स्थिती' },
      },
      guidanceTitlePrefix: 'तातडीची सुरक्षा पावले',
      doNotTitle: 'महत्त्वाची सावधगिरी (हे करू नका)',
      readAloudBtn: 'वाचून ऐकवा',
      stopVoiceBtn: 'आवाज थांबवा',
      backToCategoriesBtn: 'मुख्य प्रकारांकडे परत जा',
      quickAskTitle: 'किंवा काय झाले ते लिहा / बोला',
      quickAskPlaceholder: 'उदा. "कोणीतरी पडले आहे" किंवा "स्थानकात धूर दिसतोय"',
      quickAskBtn: 'स्थिती ओळखा व पावले दाखवा',
      quickAskAnalyzing: 'सुरक्षा मार्गदर्शन तपासत आहे…',
      quickAskOfflineNote: 'ऑफलाइन प्रमाणित सुरक्षा नियम वापरले आहेत (इंटरनेट आवश्यक नाही).',
      stationSectionTitle: 'स्थानक माहिती',
      unknownStationLabel: 'मला सध्याचे स्थानक माहित नाही',
      stationOperationalLabel: 'स्थानक स्थिती',
      stationLinesLabel: 'मेट्रो मार्ग',
      stationAccessibilityLabel: 'नोंदवलेल्या स्थानक सुविधा',
      openIndoorGuideBtn: 'अंतर्गत स्थानक मार्गदर्शक पहा',
      reportTitle: 'ऐच्छिक सुरक्षा / आणीबाणी नोंद',
      privacyNotice: 'गोपनीयता व सुरक्षा सूचना: सुरक्षित असल्यास फक्त आवश्यक तेवढीच माहिती द्या. वैयक्तिक माहिती टाळा. हा फॉर्म भरणे ऐच्छिक आहे.',
      descriptionLabel: 'थोडक्यात माहिती (ऐच्छिक)',
      descriptionPlaceholder: 'काय घडले किंवा तुम्ही कोठे आहात (प्लॅटफॉर्म, गेट, डबा) ते थोडक्यात लिहा…',
      immediateNeedLabel: 'सध्या तातडीने मानवी मदतीची गरज आहे',
      optionalContactLabel: 'ऐच्छिक संपर्क क्रमांक (केवळ गरज असल्यास)',
      optionalContactPlaceholder: 'ऐच्छिक — रिकामे ठेवू शकता',
      submitReportBtn: 'नोंद सबमिट करा',
      submittingBtn: 'सबमिट होत आहे…',
      reportSuccessTitle: 'सुरक्षा नोंद जतन झाली',
      reportReferencePrefix: 'संदर्भ क्रमांक',
      reportNotDispatchedNote: 'टीप: अॅपमधील नोंद आपोआप कर्मचाऱ्यांना पाठवली जात नाही. कृपया जवळच्या कर्मचाऱ्यांना भेटा किंवा ११२ वर कॉल करा.',
      reportOfflineDisabled: 'इंटरनेट बंद आहे — ऑनलाइन नोंद सध्या पाठवता येत नाही. कृपया ११२ किंवा स्थानक कर्मचाऱ्यांची मदत घ्या.',
    },
  },

  hi: {
    brand: {
      name: 'MetroMitra',
      subtitle: 'आसान मेट्रो मददगार',
      tagline: 'हिन्दी, मराठी और अंग्रेज़ी में आसान मेट्रो मदद',
      phaseBadge: 'पुणे मेट्रो मदद',
      skipToMain: 'मुख्य भाग पर जाएं',
    },
    languages: {
      en: 'English',
      mr: 'मराठी',
      hi: 'हिन्दी',
    },
    nav: {
      primarySection: 'मुख्य मदद',
      aiModulesSection: 'और मेट्रो सुविधाएं',
      supportSection: 'सेटिंग्स और जानकारी',
      moreMenu: 'मेनू',
      closeMenu: 'मेनू बंद करें',
      home: 'होम',
      journeyPlanner: 'मेट्रो खोजें',
      indoorNavigation: 'स्टेशन के अंदर का रास्ता',
      visualNavigator: 'फोटो बोर्ड पढ़ें',
      announcementInterpreter: 'घोषणा सुनें',
      aiAssistant: 'मदद पूछें',
      journeyRecovery: 'स्टेशन छूटा? मदद',
      smartAssistanceCard: 'स्टाफ मदद कार्ड',
      issueReporting: 'समस्या बताएं',
      preferences: 'मेरी सुविधा और भाषा',
      aboutResponsibleAi: 'सुरक्षा और जानकारी',
      emergencyAssistance: 'आपातकालीन मदद',
      emergencyHelpShort: 'आपातकालीन',
      bottomHome: 'होम',
      bottomPlanner: 'रास्ता',
      bottomVisual: 'फोटो',
      bottomAudio: 'सुनें',
      bottomAssistant: 'पूछें',
      bottomPreferences: 'सेटिंग्स',
    },
    status: {
      ready: 'तैयार',
      upcoming: 'जल्द',
      online: 'ऑनलाइन',
      offline: 'इंटरनेट नहीं',
      apiConnected: 'जुड़ा हुआ है',
      apiDisconnected: 'संपर्क नहीं',
      geminiReady: 'मददगार तैयार',
      geminiUnconfigured: 'मददगार सेटअप बाकी',
      transitUnpopulated: 'नक्शा प्रतीक्षित',
      transitLoaded: 'पुणे मेट्रो नक्शा तैयार',
      checking: 'जाँच हो रही है…',
    },
    journeyStages: {
      pre_trip: 'सफर से पहले',
      entering_station: 'स्टेशन में जाते समय',
      concourse: 'टिकट काउंटर के पास',
      platform: 'प्लेटफ़ॉर्म पर इंतज़ार',
      on_train: 'ट्रेन के अंदर',
      interchange: 'ट्रेन बदलते समय',
      exiting: 'बाहर निकलते समय',
      disruption: 'भटक गए / मदद चाहिए',
    },
    home: {
      heroTitle: 'आपको कहाँ जाना है?',
      heroDescription: 'नीचे अपना शुरू और आखिरी स्टेशन चुनें, या फोटो व बोलकर मदद के लिए बड़ा बटन दबाएं।',
      listenWelcome: 'सुनकर समझें',
      welcomeSpokenText:
        'मेट्रो मित्र में आपका स्वागत है। आप अभी कहाँ हैं और कहाँ जाना चाहते हैं वह चुनें, और मेरा रास्ता दिखाएं पर दबाएं। या स्टेशन के बोर्ड का फोटो पढ़ने के लिए फोटो बोर्ड पढ़ें दबाएं।',
      languageLabel: 'अपनी भाषा चुनें',
      originLabel: 'कहाँ से (शुरुआती स्टेशन)',
      originPlaceholder: 'स्टेशन चुनें',
      destinationLabel: 'कहाँ जाना है (आखिरी स्टेशन)',
      destinationPlaceholder: 'स्टेशन चुनें',
      swapStations: 'बदलें',
      saveDraftAction: 'सहेजें',
      clearDraftAction: 'हटाएं',
      draftSavedMessage: 'यात्रा सहेजी गई।',
      plannerNotice: 'यह दिखाता है कि कौन सी ट्रेन पकड़नी है और ट्रेन कहाँ बदलनी है।',
      journeySummaryTitle: 'आपका वर्तमान सफर',
      journeySummaryEmpty: 'अभी कोई सफर नहीं चुना गया है।',
      journeySummaryActive: 'सहेजा गया सफर',
      currentStationLabel: 'आप अभी यहाँ हैं',
      openPlannerAction: 'मेरा रास्ता दिखाएं',
      openRecoveryAction: 'स्टेशन छूट गया? यहाँ दबाएं',
      primaryActionsTitle: 'मदद के आसान तरीके',
      visualNavTitle: 'बोर्ड का फोटो पढ़ें',
      visualNavDesc: 'स्टेशन बोर्ड, नक्शा या लिफ़्ट साइन का फोटो खींचें। हम आसान हिन्दी में समझाएंगे।',
      visualNavCta: 'फोटो खींचें / चुनें',
      assistantTitle: 'मदद पूछें',
      assistantDesc: 'स्टेशन, लिफ़्ट या रास्ते के बारे में कोई भी सवाल पूछें।',
      assistantCta: 'सवाल पूछें',
      preferencesSummaryTitle: 'आपकी भाषा और सुविधा',
      editPreferencesCta: 'बदलें',
      activeProfileLabel: 'यात्री प्रकार',
      activeAccessibilityLabel: 'आपकी सुविधा',
      noAccessibilityFlags: 'सामान्य दृश्य',
      featureAvailabilityTitle: 'अभी क्या उपलब्ध है',
      featureAvailabilityDesc: 'रास्ता खोजक, फोटो पाठक, सवाल मदद और भटकने पर मदद तैयार है।',
      connectivityTitle: 'कनेक्शन',
      networkLabel: 'इंटरनेट',
      backendHealthLabel: 'ऐप सर्वर',
      geminiServiceLabel: 'स्मार्ट मददगार',
      transitDataLabel: 'मेट्रो नक्शा',
      responsibleAiTitle: 'सुरक्षित और सच्ची मदद',
      responsibleAiSummary: 'हम ट्रेन का समय या लिफ़्ट की हालत अपने मन से नहीं बताते। ताज़ा जानकारी स्टेशन स्टाफ से पूछें।',
      learnMoreCta: 'नियम पढ़ें',
    },
    profiles: {
      regular_commuter: {
        label: 'रोज़ाना यात्री',
        description: 'रोज़मर्रा के सफर के लिए तेज़ और आसान।',
      },
      student: {
        label: 'छात्र',
        description: 'कॉलेज और शहर के सफर के लिए आसान रास्ता।',
      },
      working_professional: {
        label: 'कामकाजी यात्री',
        description: 'साफ़ स्टेशन और ट्रेन बदलने की जानकारी।',
      },
      senior_citizen: {
        label: 'बुजुर्ग / वरिष्ठ',
        description: 'बड़े अक्षर, आसान शब्द और लिफ़्ट की मदद।',
      },
      first_time_traveller: {
        label: 'पहली बार सफर',
        description: 'पहली बार मेट्रो में सफर करने वालों के लिए आसान मदद।',
      },
      tourist: {
        label: 'मेहमान / पर्यटक',
        description: 'हिन्दी, मराठी या अंग्रेज़ी में आसान मार्गदर्शन।',
      },
      wheelchair_user: {
        label: 'व्हीलचेयर यात्री',
        description: 'सीढ़ी नहीं; सिर्फ़ लिफ़्ट और रैंप की जानकारी।',
      },
      custom: {
        label: 'मेरी अपनी पसंद',
        description: 'हर विकल्प खुद चुनें।',
      },
    },
    preferenceFlags: {
      avoidStairs: {
        label: 'मैं सीढ़ियां नहीं लेना चाहता',
        description: 'सीढ़ियों की जगह लिफ़्ट या रैंप को प्राथमिकता दें।',
      },
      preferStepFree: {
        label: 'बिना सीढ़ी (Step-free) रास्ता',
        description: 'समतल रास्ता और लिफ़्ट की याद दिलाएं।',
      },
      minimizeWalking: {
        label: 'कम से कम पैदल चलना',
        description: 'स्टेशन बदलने और चलने की सलाह संक्षिप्त रखें।',
      },
      wheelchairUser: {
        label: 'मैं व्हीलचेयर का उपयोग करता हूँ',
        description: 'लिफ़्ट/रैंप जानकारी जांचें और अपुष्ट स्टेशनों पर स्पष्ट चेतावनी दें।',
      },
      extraTransferTime: {
        label: 'प्लेटफ़ॉर्म बदलने के लिए अतिरिक्त समय',
        description: 'इंटरचेंज स्टेशन पर आराम से समय लेने की सलाह जोड़ें।',
      },
      staffAssistanceNeeded: {
        label: 'मुझे मेट्रो स्टाफ की मदद चाहिए',
        description: 'हेल्प डेस्क और द्विभाषी स्टाफ कार्ड दिखाने की सलाह दें।',
      },
      simplifiedInstructions: {
        label: 'सरल निर्देश (Simple Mode)',
        description: 'बहुत आसान और छोटे क्रमांकित चरणों में मार्गदर्शन दिखाएं।',
      },
      largeText: {
        label: 'बड़े अक्षर (छोटे अक्षर पढ़ने में कठिनाई)',
        description: 'हर स्क्रीन पर अक्षरों का आकार बड़ा और साफ़ करें।',
      },
      highContrast: {
        label: 'हाई कॉन्ट्रास्ट (High Contrast)',
        description: 'गहरे काले-सफ़ेद रंग, मोटे बॉर्डर और साफ़ फ़ोकस दिखाएं।',
      },
      screenReaderFriendly: {
        label: 'स्क्रीन-रीडर अनुकूल नियंत्रण',
        description: 'बटनों और मेनू के लिए साफ़ वर्णनात्मक लेबल उपयोग करें।',
      },
      voiceAssistance: {
        label: 'बोलकर मार्गदर्शन (Voice Navigation)',
        description: 'आपकी चुनी भाषा में पढ़कर सुनाने की सुविधा चालू करें।',
      },
      hearingImpaired: {
        label: 'घोषणा सुनने में कठिनाई',
        description: 'स्टेशन घोषणाओं को मुख्य शब्दों सहित साफ़ टेक्स्ट में दिखाएं।',
      },
      visualAlerts: {
        label: 'ज़रूरी जानकारी को विज़ुअल हाइलाइट करें',
        description: 'ज़रूरी निर्देश और चेतावनियां साफ़ बॉक्स में उभारें।',
      },
    },
    preferencesPage: {
      title: 'सुलभता, सुविधा और भाषा',
      subtitle: 'चलने, देखने, सुनने और भाषा की प्राथमिकता चुनें। सब अपने आप सहेजा जाता है।',
      voluntaryNoticeTitle: 'आपकी पसंद और गोपनीयता',
      voluntaryNoticeBody: 'जो आपको आसान लगे वही चुनें। सारी जानकारी सिर्फ़ आपके फ़ोन में रहती है।',
      profileSectionTitle: '1. सफर कौन कर रहा है? (वैकल्पिक)',
      profileSectionDesc: 'अपने हिसाब से सही विकल्प चुनें या नीचे हर सेटिंग खुद बदलें।',
      applyProfileDefaultsLabel: 'मेरी पसंद के हिसाब से आसान सेटिंग्स अपने आप चालू करें',
      accessibilitySectionTitle: '2. सुलभता और सुविधा सेटिंग्स',
      accessibilitySectionDesc: 'ज़रूरत के हिसाब से नीचे के बटन चालू करें।',
      mobilitySectionTitle: '2A. चलने व व्हीलचेयर सुविधा',
      mobilitySectionDesc: 'सीढ़ी-मुक्त रास्ता, लिफ़्ट, कम चलना और स्टाफ सहायता चुनें।',
      visualSectionTitle: '2B. देखने व आवाज़ की सुविधा',
      visualSectionDesc: 'बड़े अक्षर, हाई कॉन्ट्रास्ट, स्क्रीन रीडर और बोलकर मदद चुनें।',
      hearingSectionTitle: '2C. सुनने व सरल पढ़ने की सुविधा',
      hearingSectionDesc: 'टेक्स्ट में घोषणाएं, विज़ुअल अलर्ट और सरल चरणबद्ध निर्देश।',
      speechRateTitle: 'बोलने की गति (Voice Speed)',
      speechRateDesc: 'सुनने के लिए धीमी, सामान्य या तेज़ आवाज़ चुनें।',
      testVoiceBtn: 'आवाज़ जांचें',
      speechRates: {
        slow: 'धीमी व साफ़',
        normal: 'सामान्य',
        fast: 'तेज़',
      },
      languageSectionTitle: '3. पसंदीदा भाषा',
      languageSectionDesc: 'सारे शब्द और आवाज़ इसी भाषा में आएंगे।',
      resetButton: 'सामान्य करें',
      savedBanner: 'सहेज लिया गया!',
      resetBanner: 'सेटिंग्स सामान्य हो गईं।',
      lastUpdatedLabel: 'आखिरी सहेजा गया',
      neverUpdated: 'सामान्य सेटिंग्स चालू हैं',
    },
    aiGuidance: {
      observedTitle: 'फोटो / सवाल में क्या दिखा',
      noObservations: 'कोई फोटो नहीं जोड़ा गया।',
      meaningTitle: 'आसान भाषा में मतलब',
      nextActionTitle: 'अब क्या करना है',
      noNextActions: 'अलग से कुछ करने की ज़रूरत नहीं है।',
      accessibilityTitle: 'लिफ़्ट और सुविधा की बात',
      noAccessibilityNotes: 'कोई खास बात नहीं।',
      evidenceTitle: 'यह जानकारी कहाँ से आई',
      confirmationTitle: 'स्टेशन पर इसकी पुष्टि करें',
      noUnknowns: 'सब साफ़ है।',
      clarificationTitle: 'कृपया और साफ़ फोटो या जानकारी दें',
      staffConfirmationAlert: 'लिफ़्ट चालू है या नहीं और अगली ट्रेन कब है, यह स्टेशन गार्ड या स्टाफ से ज़रूर पूछें।',
      evidenceLabels: {
        VERIFIED: 'असली नक्शा',
        OBSERVED: 'फोटो में दिखा',
        UNCONFIRMED: 'स्टाफ से पूछें',
      },
      sourceRefPrefix: 'स्रोत',
      playVoice: 'सुनें',
      stopVoice: 'बंद करें',
      voiceUnavailable: 'इस फ़ोन में इस भाषा की आवाज़ नहीं है। कृपया नीचे लिखा हुआ पढ़ें।',
      metaModelLabel: 'मॉडल',
      metaLatencyLabel: 'समय',
      metaTokensLabel: 'टोकन',
      downgradedNote: 'बिना पुष्टि वाली बात जाँच के लिए रखी गई',
      traceTitle: 'यह जवाब कैसे बना',
      tracePreferencesLabel: 'आपकी सेटिंग्स',
      traceToolsLabel: 'नक्शा जाँच',
      traceNoTools: 'सीधे जवाब दिया गया।',
      traceUnknownsLabel: 'स्टेशन पर पूछने वाली बातें',
    },
    transit: {
      searchPlaceholder: 'नाम लिखकर खोजें…',
      searchInputPlaceholder: 'स्टेशन खोजें (जैसे: वनाज़, स्वारगेट)…',
      noStationsMatch: 'कोई स्टेशन नहीं मिला।',
      interchangeBadge: 'यहाँ ट्रेन बदलें',
      nonOperationalBadge: 'अभी बंद है',
      stopsUnit: 'स्टेशन',
      interchangeAt: 'यहाँ ट्रेन बदलें',
      sameStationBadge: 'आप वहीं हैं',
      routeUnavailableTitle: 'यहाँ से सफर शुरू नहीं हो सकता',
      documentedAccessibilityTitle: 'लिफ़्ट और रैंप जानकारी',
      liveConfirmationWarning: 'लिफ़्ट अभी चालू है या नहीं, स्टेशन स्टाफ से पूछें।',
      limitationsTitle: 'नक्शा स्रोत और जानकारी',
      dataSourceLabel: 'असली वेबसाइट',
      verifiedOnLabel: 'जाँच तिथि',
      unpopulatedMetricsNote: 'टिकट का किराया और ट्रेन का ठीक समय यहाँ नहीं दिखाया गया है — कृपया स्टेशन बोर्ड देखें।',
      skippedNoticePrefix: 'ट्रेन इस स्टेशन पर नहीं रुकती',
      showAllStops: 'सभी स्टेशनों के नाम देखें',
      hideAllStops: 'नाम छिपाएं',
      getOnLabel: 'यहाँ चढ़ें',
      getOffLabel: 'यहाँ उतरें',
      listenRoute: 'रास्ता सुनें',
      stopListen: 'आवाज़ बंद करें',
      detailsToggle: 'लिफ़्ट जानकारी और नक्शा स्रोत',
      simpleStepsTitle: 'सरल चरणबद्ध सफर निर्देश',
      accessibilityOverviewTitle: 'सुलभता और लिफ़्ट विवरण',
      stepFreeDocumentedBadge: 'लिफ़्ट/रैंप जानकारी दर्ज',
      accessibilityUnavailableBadge: 'सुलभता जानकारी उपलब्ध नहीं',
      confirmAtStationBadge: 'स्टेशन पर लाइव पुष्टि करें',
      confirmedFeaturesLabel: 'दर्ज स्टेशन सुविधाएं',
      unavailableAndStaffLabel: 'अपुष्ट जानकारी व स्टाफ जाँच',
    },
    journeyPlannerPage: {
      title: 'मेट्रो रास्ता खोजें',
      subtitle: 'आप कहाँ हैं और कहाँ जाना चाहते हैं वह चुनें।',
      originLabel: 'कहाँ से (शुरुआती स्टेशन)',
      destinationLabel: 'कहाँ जाना है (आखिरी स्टेशन)',
      swapBtn: 'बदलें',
      calculateBtn: 'मेरा रास्ता दिखाएं',
      calculatingBtn: 'रास्ता देख रहे हैं…',
      startJourneyBtn: 'यह सफर सहेजें',
      journeyStartedBanner: 'सफर सहेज लिया गया! ऊपर बताए तरीके से सफर करें।',
      currentStationSectionTitle: 'बताएं कि आप अभी कहाँ हैं',
      currentStationLabel: 'आप अभी किस स्टेशन पर हैं?',
      manualLocationNotice: 'हम आपका फ़ोन लोकेशन ट्रैक नहीं करते। ज़रूरत हो तो खुद चुनें।',
      preferenceSummaryTitle: 'आपकी सुविधा',
      recoveryLinkCta: 'स्टेशन छूट गया? मदद लें',
      offlineCalculatedNotice:
        'सहेजे गए मेट्रो डेटा से ऑफ़लाइन रास्ता निकाला गया है। ऑफ़लाइन होने पर लिफ़्ट और सुलभता विवरण की पुष्टि नहीं हो सकती — कृपया स्टेशन स्टाफ़ से पुष्टि करें।',
      saveNamedTripBtn: 'ऑफ़लाइन सफ़र सहेजें',
      savedNamedTripBanner: 'आपकी ऑफ़लाइन यात्रा सूची में सहेजा गया।',
    },
    journeyRecoveryPage: {
      title: 'यात्रा रिकवरी और सहायता (Journey Recovery)',
      subtitle: 'बताएं कि क्या समस्या हुई और आप कहाँ हैं। हम सुरक्षित और सटीक आगे के कदम दिखाएंगे।',
      savedJourneyLabel: 'सक्रिय सफर',
      scenarioLabel: '1. क्या समस्या हुई?',
      scenarios: {
        missed_train: {
          label: 'मेरी ट्रेन छूट गई',
          description: 'मेरे चढ़ने से पहले ट्रेन निकल गई।',
        },
        wrong_train: {
          label: 'गलत ट्रेन में बैठ गया',
          description: 'किसी दूसरी लाइन या गलत ट्रेन में चढ़ गए।',
        },
        wrong_direction: {
          label: 'उल्टी दिशा में जा रहा हूँ',
          description: 'विपरीत दिशा में सफर हो गया है।',
        },
        missed_interchange: {
          label: 'इंटरचेंज स्टेशन छूट गया',
          description: 'ज़िला न्यायालय पर ट्रेन बदलना छूट गया।',
        },
        missed_stop: {
          label: 'मेरा स्टेशन आगे निकल गया',
          description: 'सही स्टेशन पर उतरना छूट गया।',
        },
        wrong_station: {
          label: 'गलत स्टेशन पर उतर गया',
          description: 'जल्दी या दूसरे स्टेशन पर उतर गए।',
        },
        wrong_route: {
          label: 'गलत रास्ता / लाइन',
          description: 'सही मार्ग फिर से निकालें।',
        },
        destination_change: {
          label: 'मुझे मंज़िल बदलनी है',
          description: 'यहाँ से किसी नए स्टेशन जाना है।',
        },
        platform_confusion: {
          label: 'मुझे प्लेटफ़ॉर्म नहीं मिल रहा',
          description: 'लाइन और बोर्ड की जानकारी देखें।',
        },
        accessible_alternative: {
          label: 'सुलभ / लिफ़्ट विकल्प चाहिए',
          description: 'बिना सीढ़ी और लिफ़्ट प्राथमिकता वाला रास्ता।',
        },
        disruption: {
          label: 'सेवा में बाधा / ट्रेन रुकी है',
          description: 'वैकल्पिक मार्ग और जाँच निर्देश देखें।',
        },
        other: {
          label: 'कोई अन्य यात्रा समस्या',
          description: 'दिशा और स्टाफ मदद कार्ड लिंक पाएं।',
        },
      },
      currentStationLabel: '2. आप अभी किस स्टेशन पर हैं?',
      destinationLabel: '3. आपको आखिर में कहाँ जाना है?',
      destinationOptionalLabel: '3. आपको कहाँ जाना है? (वैकल्पिक)',
      optionalDetailsTitle: 'अतिरिक्त यात्रा जानकारी (यदि पता हो)',
      originalOriginLabel: 'मूल शुरुआती स्टेशन',
      lastKnownStationLabel: 'आखिरी देखा गया स्टेशन',
      currentLineLabel: 'वर्तमान मेट्रो लाइन (यदि पता हो)',
      unknownLineOption: 'पता नहीं',
      travelDirectionLabel: 'यात्रा की दिशा (यदि पता हो)',
      travelDirectionPlaceholder: 'उदा. स्वारगेट / वनाज़ की ओर',
      customNoteLabel: 'संक्षिप्त विवरण (वैकल्पिक)',
      customNotePlaceholder: 'उदा. गेट 1 के पास लिफ़्ट बंद है',
      calculateRecoveryBtn: 'सही रिकवरी रास्ता दिखाएं',
      calculatingBtn: 'रास्ता निकाल रहे हैं…',
      applyRecoveryBtn: 'यह नया सफर सहेजें',
      appliedBanner: 'नया सफर सहेज लिया गया!',
      aiExplanationTitle: 'आसान चरणबद्ध मदद',
      aiUnavailablePrefix: 'सत्यापित रास्ता ऊपर दिखाया गया है। अतिरिक्त AI टिप उपलब्ध नहीं है',
      noRealTimeTrainNote: 'चढ़ने से पहले स्टेशन डिस्प्ले बोर्ड देखें या स्टाफ से पूछें। हम समय या प्लेटफ़ॉर्म नंबर मन से नहीं बनाते।',
      missingCurrentError: 'कृपया चुनें कि आप अभी किस स्टेशन पर हैं।',
      missingDestError: 'कृपया अपना गंतव्य स्टेशन चुनें।',
      backendErrorFallback: 'सर्वर से जुड़ने में समस्या हुई। यात्रा प्लानर खोलें या सहेजा गया सफर देखें।',
      offlineCalculatedNotice:
        'सहेजे गए पुणे मेट्रो डेटा से ऑफ़लाइन सहायता मार्गदर्शन दिखाया गया है। बिना इंटरनेट लाइव ट्रेन स्थिति नहीं जांची जा सकती।',
      openPlannerFallbackBtn: 'यात्रा प्लानर खोलें',
      statusLabels: {
        route_calculated: 'रास्ता तैयार है',
        passenger_information_needed: 'यात्री जानकारी आवश्यक',
        information_unavailable: 'जानकारी उपलब्ध नहीं',
        staff_confirmation_recommended: 'स्टाफ पुष्टि आवश्यक',
      },
      readAloudBtn: 'निर्देश सुनें',
      situationCurrentLabel: 'वर्तमान स्टेशन',
      situationDestLabel: 'लक्ष्य स्टेशन',
      notSetText: 'अभी चुना नहीं गया',
      comparisonLabel: 'रास्ते की तुलना',
      originalWasPrefix: 'मूल सफर था',
      verifiedFactsTitle: 'सत्यापित स्टेशन व मार्ग तथ्य',
      staffNotesTitle: 'स्टेशन पर पुष्टि आवश्यक',
      changeDestBtn: 'मंज़िल बदलें',
      recalculateBtn: 'फिर से निकालें',
      returnOriginalBtn: 'मूल सफर पर लौटें',
      askAiBtn: 'AI मदद पूछें',
      reportProblemBtn: 'समस्या रिपोर्ट करें',
    },
    visualNavigatorPage: {
      headerBadge: 'AI विज़ुअल नेविगेटर',
      title: 'बोर्ड का फोटो पढ़ें',
      subtitle: 'स्टेशन बोर्ड, नक्शा या लिफ़्ट साइन का फोटो खींचें। हम आसान हिन्दी में मतलब बताएंगे।',
      privacyNote: 'आपका फोटो सिर्फ़ मेमोरी में जांचा जाता है और सहेजा नहीं जाता।',
      capturePhotoBtn: 'फोटो खींचें (कैमरा)',
      uploadImageBtn: 'फ़ोन से फोटो चुनें',
      replaceImageBtn: 'दूसरा फोटो लें',
      removeImageBtn: 'फोटो हटाएं',
      supportedFormatsHint: 'ऊपर बटन दबाकर साफ़ फोटो चुनें (JPEG, PNG, WebP अधिकतम 4 MB)।',
      previewAlt: 'आपका फोटो',
      compressedInfo: 'फोटो तैयार है',
      journeyStageLabel: 'आप कहाँ हैं? (वैकल्पिक)',
      currentStationLabel: 'स्टेशन का नाम (वैकल्पिक)',
      currentStationPlaceholder: 'उदा. शिवाजी नगर',
      questionLabel: 'सवाल पूछें (वैकल्पिक)',
      questionPlaceholder: 'उदा. लिफ़्ट किस तरफ़ है?',
      quickQuestionsLabel: 'जल्दी सवाल चुनें:',
      quickQuestions: [
        'लिफ़्ट खोजें',
        'प्लेटफ़ॉर्म पहचानें',
        'यह बोर्ड समझाएं',
        'बाहर निकलने का रास्ता खोजें',
      ],
      analyzeBtn: 'मुझे यह बोर्ड समझाएं',
      analyzingBtn: 'फोटो पढ़ रहे हैं…',
      analyzingDetailStatus: 'बोर्ड का टेक्स्ट, दिशा तीर और स्टेशन सुविधाएं जांच रहे हैं…',
      cancelBtn: 'रोकें',
      retryBtn: 'फिर से कोशिश करें',
      followUpTitle: 'इस फोटो के बारे में और पूछें',
      followUpPlaceholder: 'उदा. और छोटे शब्दों में बताएं',
      followUpBtn: 'पूछें',
      unconfiguredNotice: 'इस कंप्यूटर पर स्मार्ट मददगार कुंजी अभी सेट नहीं है।',
      noImageSelectedError: 'कृपया पहले फोटो खींचें या चुनें।',
      cancelledMessage: 'रोक दिया गया।',
      clientQualityTitle: 'फोटो धुंधला या अंधेरा लग रहा है — भेजने से पहले जांचें',
      clientQualityIssues: {
        very_dark: 'बहुत अंधेरा फोटो',
        low_light: 'कम रोशनी वाला फोटो',
        overexposed: 'तेज़ चमक / सफ़ेद फोटो',
        blurry: 'फोटो धुंधला या हिला हुआ है',
        low_detail: 'कम स्पष्टता / कटा हुआ हिस्सा',
      },
      clientQualityTips: 'सुझाव: बोर्ड के पास जाएं, कैमरा स्थिर रखें, अच्छी रोशनी करें और पूरा बोर्ड कैप्चर करें।',
      offlineReason:
        'बोर्ड फ़ोटो OCR और AI विश्लेषण के लिए इंटरनेट आवश्यक है। आप अभी भी अपनी सहेजी गई यात्रा और स्टेशन जानकारी देख सकते हैं।',
      lastSavedSummaryTitle: 'अंतिम सहेजा गया साइन मार्गदर्शन सारांश (ऑफ़लाइन संदर्भ)',
      listenExplanationBtn: 'समझ सुनें',
      listenTranslationBtn: 'बोर्ड अनुवाद सुनें',
      qualityWarningTitle: 'फोटो स्पष्टता जांच',
      whatISeeTitle: 'फोटो में क्या दिख रहा है',
      textDetectedTitle: 'पहचाना गया टेक्स्ट (OCR)',
      detectedLangLabel: 'पहचानी गई भाषा',
      ocrUncertainBadge: 'अस्पष्ट टेक्स्ट',
      signsIdentifiedTitle: 'पहचाने गए बोर्ड',
      directionInfoTitle: 'दिशा तीर जानकारी',
      arrowCautionNote: 'तीर बोर्ड की दिशा दिखाता है; चलने से पहले रास्ता जांचें।',
      platformInfoTitle: 'प्लेटफ़ॉर्म और मेट्रो लाइन जानकारी',
      facilitiesTitle: 'दिखी हुई सुविधाएं',
      facilityStatusLabels: {
        visually_observed: 'फोटो में दिखा',
        verified_station_data: 'सत्यापित स्टेशन डेटा',
        not_confirmed: 'पुष्टि नहीं',
      },
    },
    assistantPage: {
      badge: 'एजेंटिक मल्टीमोडल मददगार',
      title: 'MetroMitra से पूछें',
      subtitle: 'नीचे दिए तैयार सवाल पर दबाएं, बोलें, या स्टेशन का फोटो अथवा घोषणा ऑडियो जोड़ें।',
      contextBannerTitle: 'आपकी सेटिंग्स',
      journeyStageLabel: 'आप कहाँ हैं?',
      currentStationLabel: 'स्टेशन का नाम (वैकल्पिक)',
      currentStationPlaceholder: 'उदा. ज़िला न्यायालय',
      attachImageBtn: 'फोटो जोड़ें',
      attachAudioBtn: 'ऑडियो जोड़ें',
      removeAttachmentBtn: 'हटाएं',
      messageLabel: 'अपना सवाल यहाँ लिखें',
      messagePlaceholder: 'उदा. वनाज़ से स्वारगेट कैसे जाएं?',
      sendBtn: 'पूछें',
      sendingBtn: 'जवाब ढूंढ रहे हैं…',
      activeStatusMessage: 'आपका अनुरोध समझकर सत्यापित मेट्रो टूल चला रहे हैं…',
      cancelBtn: 'रोकें',
      retryBtn: 'फिर से कोशिश करें',
      resetConversationBtn: 'नई बातचीत शुरू करें',
      emptyStateTitle: 'शुरू करने के लिए किसी सवाल पर दबाएं',
      emptyStateBody: 'आप हिन्दी, मराठी या अंग्रेज़ी में लिख सकते हैं, बोल सकते हैं या फोटो/ऑडियो जोड़ सकते हैं।',
      unconfiguredNotice: 'इस कंप्यूटर पर स्मार्ट मददगार कुंजी अभी सेट नहीं है।',
      youLabel: 'आप',
      assistantLabel: 'MetroMitra मददगार',
      cancelledMessage: 'रोक दिया गया।',
      understoodLabel: 'समझा गया अनुरोध',
      fallbackNotice: 'AI सेवा अस्थायी रूप से व्यस्त थी; नीचे सत्यापित मेट्रो परिणाम दिखाए गए हैं।',
      alternativeProviderNotice: 'AI असिस्टेंट अस्थायी रूप से किसी वैकल्पिक सेवा का उपयोग कर रहा है।',
      toolsExecutedTitle: 'उपयोग किए गए सत्यापित टूल',
      saveTripBtn: 'यह सफर सहेजें',
      tripSavedBanner: 'सफर आपकी सक्रिय यात्रा में सहेज लिया गया!',
      openStaffCardLink: 'स्टाफ हेल्प कार्ड खोलें',
      staffCardTitle: 'बहुभाषी स्टाफ सहायता कार्ड',
      announcementTitle: 'घोषणा अनुवाद',
      decisionTraceTitle: 'एजेंट निर्णय ट्रेस और सत्यापित प्रमाण',
      verifiedInfoLabel: 'सत्यापित जानकारी',
      unavailableInfoLabel: 'पुष्टि आवश्यक / अनुपलब्ध',
      prefsAppliedLabel: 'लागू प्राथमिकताएं',
      openPlannerFallback: 'यात्रा प्लानर खोलें',
      openRecoveryFallback: 'यात्रा रिकवरी खोलें',
    },
    upcomingPage: {
      badge: 'जल्द आ रहा है',
      unavailableNoticeTitle: 'अभी शुरू नहीं हुआ है',
      unavailableNoticeBody: 'यह सुविधा जल्द शुरू होगी। हम कोई नकली जवाब नहीं दिखाते।',
      plannedCapabilitiesTitle: 'जल्द क्या मिलेगा',
      dependenciesTitle: 'तैयारी',
      geminiDependencyLabel: 'स्मार्ट मददगार',
      transitDependencyLabel: 'मेट्रो नक्शा',
      personalizedContextLabel: 'आपकी सुविधा',
      personalizedContextReady: 'सहेजी हुई और तैयार',
      backHomeCta: 'होम पर जाएं',
      customizePrefsCta: 'सेटिंग्स बदलें',
      features: {
        announcementInterpreter: {
          title: 'स्टेशन घोषणा सुनें और पढ़ें',
          subtitle: 'स्टेशन के माइक की घोषणा अपनी भाषा में साफ़ पढ़ें।',
          summary: 'स्टेशन पर बजने वाली घोषणाओं को आसान पढ़ने लायक शब्दों में दिखाएगा।',
          plannedItems: [
            'स्टेशन घोषणा की आवाज़ रिकॉर्ड करना',
            'हिन्दी, मराठी या अंग्रेज़ी में आसान मतलब',
            'प्लेटफ़ॉर्म बदलने की साफ़ सूचना',
          ],
        },
        smartAssistanceCard: {
          title: 'स्टाफ मदद कार्ड',
          subtitle: 'स्टेशन गार्ड को दिखाने के लिए बड़े अक्षरों वाला मदद कार्ड।',
          summary: 'आपको कहाँ जाना है और लिफ़्ट की मदद चाहिए यह साफ़ दिखाता है।',
          plannedItems: [
            'स्थानीय भाषाओं में बड़ा साफ़ कार्ड',
            'बिना इंटरनेट के भी दिखा सकते हैं',
            'सिर्फ़ आपकी चुनी हुई जानकारी ही दिखेगी',
          ],
        },
        issueReporting: {
          title: 'खराब लिफ़्ट या बोर्ड की शिकायत',
          subtitle: 'लिफ़्ट बंद हो या बोर्ड न हो तो बताएं।',
          summary: 'बंद लिफ़्ट या रास्ते की रुकावट को दर्ज करने में मदद करेगा।',
          plannedItems: [
            'लिफ़्ट, रैंप या बोर्ड की समस्या चुनें',
            'फ़ोटो जोड़ सकते हैं',
            'बिना नकली नंबर के साफ़ रिकॉर्ड',
          ],
        },
      },
    },
    aboutPage: {
      title: 'सुरक्षा और ऐप जानकारी',
      subtitle: 'MetroMitra AI — हर यात्री के लिए आसान और सच्ची पुणे मेट्रो मदद।',
      missionTitle: 'यह ऐप क्यों बनाया',
      missionBody:
        'पहली बार मेट्रो में बैठने वाले, बुजुर्ग, छात्र और बाहर से आए मेहमान — कोई भी हिन्दी, मराठी या अंग्रेज़ी में आसानी से सफर कर सके, इसलिए यह ऐप बनाया गया है।',
      audienceTitle: 'सबके लिए आसान',
      audienceItems: [
        'नए यात्री जिन्हें बड़े स्टेशन पर रास्ता समझने में दिक्कत होती है',
        'बुजुर्ग जिन्हें बड़े अक्षर, आवाज़ और लिफ़्ट की मदद चाहिए',
        'हिन्दी, मराठी या अंग्रेज़ी बोलने वाले छात्र और रोज़ के यात्री',
        'व्हीलचेयर यात्री जिन्हें बिना सीढ़ी का रास्ता चाहिए',
      ],
      principlesTitle: 'हमारी सुरक्षा के वादे',
      principles: [
        {
          title: 'कोई नकली समय या अंदाज़ा नहीं',
          body: 'रास्ते असली पुणे मेट्रो सूची पर आधारित हैं। फोटो धुंधला हो या लिफ़्ट की हालत पता न हो, तो हम स्टाफ से पूछने को कहते हैं।',
        },
        {
          title: 'आपकी गोपनीयता सुरक्षित',
          body: 'लॉगिन की ज़रूरत नहीं, GPS ट्रैक नहीं होता, और फोटो पढ़ने के बाद सहेजे नहीं जाते।',
        },
        {
          title: 'आपकी पसंद आपके हाथ में',
          body: 'हम फोटो देखकर कभी किसी की कमज़ोरी का अंदाज़ा नहीं लगाते।',
        },
        {
          title: 'आपकी भाषा में बोलकर मदद',
          body: 'हिन्दी, मराठी और अंग्रेज़ी में सुनें बटन से कम पढ़े-लिखे यात्री भी आसानी से समझ सकते हैं।',
        },
      ],
      architectureTitle: 'तकनीकी जानकारी (जजों के लिए)',
      architectureItems: [
        { label: 'फ्रंटएंड', value: 'React 19, Vite, TypeScript, Tailwind CSS, Browser SpeechSynthesis' },
        { label: 'बैकएंड', value: 'Node.js, Express, TypeScript, Deterministic Dijkstra Route Engine' },
        { label: 'AI इंजन', value: 'Google Gen AI SDK (@google/genai) + Native Function Calling + Evidence Validator' },
        { label: 'मेट्रो डेटा', value: 'पुणे मेट्रो पर्पल और एक्वा लाइन (punemetrorail.org)' },
      ],
    },
    common: {
      on: 'चालू',
      off: 'बंद',
      required: 'ज़रूरी',
      notRequired: 'ज़रूरी नहीं',
      available: 'तैयार',
      pending: 'जल्द',
    },
    audioPage: {
      title: 'मेट्रो घोषणा सुनें और समझें',
      subtitle: 'स्टेशन की घोषणा रिकॉर्ड करें या ऑडियो चुनें और अपनी भाषा में अर्थ पढ़ें।',
      privacyNote: 'रिकॉर्डिंग 45 सेकंड में अपने आप रुक जाती है और कभी स्थायी रूप से सहेजी नहीं जाती।',
      recordBtn: 'घोषणा रिकॉर्ड करें',
      stopRecordBtn: 'रिकॉर्डिंग रोकें',
      uploadAudioBtn: 'ऑडियो फ़ाइल चुनें',
      removeAudioBtn: 'ऑडियो हटाएं',
      supportedFormatsHint: 'WEBM, MP3, WAV, OGG, M4A, AAC, MP4 या FLAC (अधिकतम 4 MB).',
      previewLabel: 'चुना या रिकॉर्ड किया गया ऑडियो',
      questionLabel: 'सवाल (वैकल्पिक)',
      questionPlaceholder: 'जैसे: मुझे किस प्लेटफॉर्म पर इंतज़ार करना है?',
      analyzeBtn: 'घोषणा समझें',
      analyzingBtn: 'सुन रहे हैं...',
      micUnsupportedError: 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है। कृपया ऑडियो फ़ाइल अपलोड करें।',
      micDeniedError: 'माइक की अनुमति नहीं मिली। अनुमति दें या ऑडियो फ़ाइल अपलोड करें।',
      micNotFoundError: 'इस डिवाइस पर माइक नहीं मिला। कृपया ऑडियो फ़ाइल चुनें।',
      processingError: 'ऑडियो पढ़ा नहीं जा सका। कृपया दोबारा प्रयास करें।',
      noAudioError: 'कृपया पहले घोषणा रिकॉर्ड करें या ऑडियो फ़ाइल चुनें।',
      offlineReason:
        'घोषणा समझने के लिए इंटरनेट आवश्यक है। आप अभी भी अपनी सहेजी गई यात्रा और स्टेशन जानकारी देख सकते हैं।',
      lastSavedSummaryTitle: 'अंतिम सहेजा गया घोषणा सारांश (ऑफ़लाइन संदर्भ)',
      cancelledMessage: 'ऑडियो जांच रद्द कर दी गई।',
      clarityLabels: {
        clear: 'साफ़ आवाज़',
        partially_unclear: 'कुछ हिस्सा अस्पष्ट — पुष्टि करें',
        unclear: 'अस्पष्ट आवाज़ — स्टाफ से पूछें',
      },
      heardLanguageLabel: 'सुनी गई भाषा',
      unclearWarningTitle: 'कृपया स्टेशन स्टाफ से पुष्टि करें',
      transcriptTitle: 'क्या सुनाई दिया',
      translationTitle: 'आपकी भाषा में मतलब',
      nextActionTitle: 'आगे क्या करें',
      needsConfirmationTitle: 'अस्पष्ट या अपुष्ट विवरण',
      visualAlertBanner: 'विज़ुअल अलर्ट: घोषणा का टेक्स्ट नीचे बड़े रूप में है — स्टेशन बोर्ड से पुष्टि करें।',
    },
    assistanceCardPage: {
      title: 'स्टाफ को दिखाने का मदद कार्ड',
      subtitle: 'मेट्रो स्टाफ को दिखाने के लिए हिन्दी, मराठी और अंग्रेज़ी में बड़ा कार्ड बनाएं।',
      privacyNote: 'सिर्फ़ आपके चुने गए बिंदु कार्ड पर दिखते हैं। कोई अतिरिक्त जानकारी नहीं जोड़ी जाती।',
      selectNeedsTitle: 'चुनें कि आपको क्या मदद चाहिए:',
      needs: {
        finding_lift: 'लिफ़्ट ढूंढनी है',
        avoid_stairs: 'सीढ़ियों से बचना है',
        finding_platform: 'सही प्लेटफॉर्म ढूंढना है',
        ticket_instructions: 'टिकट या गेट की जानकारी समझनी है',
        finding_staff: 'मदद के लिए स्टेशन स्टाफ ढूंढना है',
        accessible_navigation: 'बिना बाधा वाला आसान रास्ता चाहिए',
        language_barrier: 'हिन्दी / मराठी / अंग्रेज़ी समझने में मदद चाहिए',
      },
      customNoteLabel: 'अतिरिक्त संदेश (वैकल्पिक)',
      customNotePlaceholder: 'जैसे: पुणे रेलवे स्टेशन प्लेटफॉर्म जाना है',
      generateBtn: 'मदद कार्ड बनाएं',
      generatingBtn: 'कार्ड बन रहा है...',
      emptySelectionError: 'कम से कम एक मदद विकल्प चुनें या छोटा नोट लिखें।',
      fullscreenBtn: 'बड़ी फुल स्क्रीन',
      exitFullscreenBtn: 'फुल स्क्रीन बंद करें',
      copyBtn: 'कॉपी करें',
      copiedBtn: 'कॉपी हो गया!',
      readAloudBtn: 'बोलकर सुनें',
      shareBtn: 'शेयर करें',
      downloadBtn: 'टेक्स्ट सेव करें',
      printBtn: 'प्रिंट करें',
      cardBannerLabel: 'यात्री मदद कार्ड',
    },
    issueReportPage: {
      title: 'स्टेशन समस्या ड्राफ़्ट',
      subtitle: 'रुके रास्ते, टूटे बोर्ड या बंद रैंप की फ़ोटो लेकर समीक्षा ड्राफ़्ट तैयार करें।',
      draftOnlyNotice: 'यह केवल आपके देखने के लिए ड्राफ़्ट है। यह अपने आप जमा नहीं होता और कोई नकली नंबर नहीं बनाता।',
      categoryLabel: 'आपने क्या समस्या देखी?',
      categories: {
        obstructed_passage: 'रास्ता रुका हुआ है',
        damaged_signage: 'बोर्ड टूटा या गायब है',
        accessibility_barrier: 'आने-जाने में बाधा',
        blocked_ramp: 'रैंप बंद है',
        unclear_passenger_info: 'भ्रामक सूचना',
        other_infrastructure: 'अन्य स्टेशन समस्या',
      },
      stationLabel: 'स्टेशन की पुष्टि करें',
      stationPlaceholder: 'स्टेशन चुनें',
      descriptionLabel: 'संक्षिप्त नोट (वैकल्पिक)',
      descriptionPlaceholder: 'जैसे: गेट 2 के पास रैंप पर सामान रखा है',
      generateBtn: 'ड्राफ़्ट रिपोर्ट बनाएं',
      generatingBtn: 'ड्राफ़्ट बन रहा है...',
      noImageError: 'कृपया पहले फ़ोटो लें या अपलोड करें।',
      noStationError: 'कृपया पहले स्टेशन चुनें।',
      draftBadge: 'समीक्षा ड्राफ़्ट — अपने आप जमा नहीं होगा',
      observedTitle: 'फ़ोटो में क्या दिखा',
      impactTitle: 'यात्रियों पर असर',
      summaryTitle: 'ड्राफ़्ट सारांश',
      correctiveActionTitle: 'सुझाई गई जांच / सुधार',
      unconfirmedTitle: 'जो फ़ोटो में नहीं दिखा / अपुष्ट',
      reviewConfirmLabel: 'कॉपी या शेयर करने से पहले मैंने यह ड्राफ़्ट, स्टेशन और फ़ोटो का विवरण जांच लिया है।',
    },
    offlineCard: {
      title: 'ऑफ़लाइन सहेजी गई यात्रा',
      staleNoticeBadge: 'ऑफ़लाइन सहेजा गया मोड',
      savedAtLabel: 'सहेजा गया समय',
      accessibilityLabel: 'सहेजी गई सुविधा जानकारी',
      retryConnectionBtn: 'कनेक्शन जांचें',
      emptyTitle: 'अभी कोई यात्रा सहेजी नहीं गई है',
      emptyBody: 'ऑनलाइन होने पर या सहेजे गए स्टेशनों से मार्ग खोजें और ऑफ़लाइन देखने के लिए सहेजें।',
      aiOfflineDisabledNote:
        'AI असिस्टेंट, फ़ोटो साइन OCR, ऑडियो व्याख्या और लाइव अलर्ट के लिए इंटरनेट ज़रूरी है। सहेजे गए मार्ग और स्टेशन डेटा ऑफ़लाइन काम करते हैं।',
      viewSavedJourneyCta: 'सहेजी गई ऑफ़लाइन यात्रा देखें',
      statusBanner: {
        online: 'ऑनलाइन',
        weak: 'कमज़ोर इंटरनेट — ऑफ़लाइन बैकअप तैयार है',
        offline: 'ऑफ़लाइन मोड — सहेजा गया मेट्रो डेटा दिख रहा है',
        reconnecting: 'वापस ऑनलाइन — स्टेशन डेटा सिंक हो रहा है…',
        cachedDataBadge: 'सहेजे गए डेटा से ऑफ़लाइन निकाला गया रास्ता',
        datasetOutdatedBadge: 'सहेजा गया डेटा पुराना हो सकता है — ऑनलाइन होने पर अपडेट करें',
        updatedToast: 'स्टेशन डेटा अपडेट हो गया',
        syncErrorToast: 'डेटा रीफ़्रेश नहीं हो सका — सहेजी गई कॉपी उपयोग हो रही है',
        quotaWarningToast: 'डिवाइस स्टोरेज लगभग भर गया है — पुराने सफ़र सहेजे न जा सकते हैं',
        lastUpdatedPrefix: 'अंतिम अपडेट',
        swUpdateReady: 'ऐप अपडेट तैयार है',
        swUpdateBtn: 'ऐप अपडेट करें',
        retrySyncBtn: 'पुनः प्रयास / सिंक',
        syncingBtn: 'सिंक हो रहा है…',
      },
      savedTripsTitle: 'सहेजे गए सफ़र (ऑफ़लाइन उपलब्ध)',
      saveCurrentTripBtn: 'यह सफ़र ऑफ़लाइन सहेजें',
      tripNamePlaceholder: 'इस सफ़र को नाम दें (वैकल्पिक)',
      renameBtn: 'नाम बदलें',
      saveNameBtn: 'सहेजें',
      cancelBtn: 'रद्द करें',
      deleteBtn: 'हटाएं',
      openOfflineBtn: 'रास्ता देखें',
      recalculateOfflineBtn: 'ऑफ़लाइन फिर से निकालें',
      recalculatedNotice: 'सहेजे गए पुणे मेट्रो डेटा से रास्ता फिर से निकाला गया।',
      availabilityTitle: 'ऑफ़लाइन काम करने वाले बनाम इंटरनेट वाले फ़ीचर',
      worksOfflineList: [
        'सहेजे गए सफ़र, नाम बदलना और ऑफ़लाइन रास्ता निकालना',
        'सहेजी गई पुणे मेट्रो स्टेशन और लाइन सूची',
        'स्मार्ट स्टाफ़ सहायता कार्ड',
        'स्टेशन इनडोर नेविगेशन गाइड',
      ],
      requiresInternetList: [
        'लाइव Gemini AI असिस्टेंट चैट',
        'कैमरा / अपलोड किए गए बोर्ड का OCR विश्लेषण',
        'स्टेशन ऑडियो घोषणा की व्याख्या',
        'लाइव देरी, व्यवधान और रियल-टाइम लिफ़्ट स्थिति',
      ],
      offlineDataStatusLabel: 'ऑफ़लाइन मेट्रो डेटा',
      freshnessLabels: {
        fresh: 'ताज़ा डेटा',
        cached: 'सहेजा गया डेटा',
        outdated: 'पुराना डेटा',
        unavailable: 'अभी सहेजा नहीं गया',
      },
    },
    lastMile: {
      title: 'उतरने के बाद आगे का रास्ता',
      honestyNote: 'उतरने वाला स्टेशन Google Maps में खुलेगा। बस या पैदल का किराया/समय यहां सहेजा नहीं गया है।',
      openGoogleMapsBtn: 'Google Maps में खोलें',
    },
    voiceSearch: {
      speakTripBtn: 'बोलकर खोजें',
      stopListeningBtn: 'सुन रहे हैं... रोकें',
      speakOriginAria: 'शुरुआती स्टेशन बोलें',
      speakDestinationAria: 'मंज़िल स्टेशन बोलें',
      speakStationBtn: 'बोलें',
      listeningPrompt: 'दोनों स्टेशन बोलें, जैसे "वनाज़ से स्वारगेट" या "पीसीएमसी से शिवाजीनगर"...',
      listeningSinglePrompt: 'स्टेशन का नाम साफ़ बोलें...',
      heardPrefix: 'सुना गया',
      matchedTripMsg: 'मिला हुआ मार्ग',
      matchedStationMsg: 'चुना गया स्टेशन',
      noMatchError: 'बोले गए शब्दों से पुणे मेट्रो स्टेशन नहीं पहचाना गया। कृपया दोबारा बोलें या सूची से चुनें।',
      micDeniedError: 'माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में अनुमति दें या सूची से चुनें।',
      unsupportedError: 'इस ब्राउज़र में वॉइस सर्च उपलब्ध नहीं है। कृपया Chrome, Edge का उपयोग करें या सूची से चुनें।',
    },
    cameraModal: {
      title: 'कैमरा फ़ोटो',
      startingCamera: 'कैमरा शुरू हो रहा है...',
      captureBtn: 'फ़ोटो खींचें',
      retakeBtn: 'फिर से लें',
      usePhotoBtn: 'यह फ़ोटो उपयोग करें',
      galleryBtn: 'गैलरी',
      switchCameraBtn: 'कैमरा बदलें',
      useFileFallbackBtn: 'फ़ोन से फ़ोटो चुनें',
      closeBtn: 'बंद करें',
      permissionDeniedError: 'कैमरा अनुमति नहीं मिली। कृपया अनुमति दें या फ़ोन से फ़ोटो चुनें।',
      noCameraError: 'इस डिवाइस पर कैमरा नहीं मिला। कृपया फ़ोन से फ़ोटो चुनें।',
      unsupportedError: 'इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। कृपया फ़ोन से फ़ोटो चुनें।',
    },
    indoorPage: {
      badge: 'स्टेशन के अंदर नेविगेशन',
      title: 'स्टेशन अंदरूनी गाइड',
      subtitle: 'लिफ़्ट, रैंप, सुविधाएं और सत्यापित अंदरूनी रास्ते देखें।',
      honestyNotice: 'सिर्फ़ सत्यापित सुविधा और नक्शा जानकारी दिखाई जाती है। बिना पुष्टि के लेआउट या दूरी नहीं बनाई जाती।',
      operationalBadge: 'यात्रियों के लिए खुला',
      selectStationLabel: 'पुणे मेट्रो स्टेशन चुनें',
      selectStationPlaceholder: '-- स्टेशन चुनें --',
      preferencesActiveNote: 'आपकी सुविधा प्राथमिकताएं लागू हैं',
      nonOperationalWarning: 'यह स्टेशन अभी चालू नहीं है। अंदरूनी नेविगेशन बंद है।',
      startLocationLabel: 'शुरुआती जगह',
      destLocationLabel: 'स्टेशन के अंदर मंज़िल',
      calculateRouteBtn: 'अंदरूनी रास्ता दिखाएं',
      loadErrorFallback: 'स्टेशन की जानकारी लोड नहीं हो सकी।',
      mapUnavailableBadge: 'सत्यापित अंदरूनी नक्शा उपलब्ध नहीं',
      mapUnavailableTitle: 'इस स्टेशन का सत्यापित अंदरूनी नक्शा अभी उपलब्ध नहीं है',
      mapUnavailableBody: 'इस स्टेशन के फ़्लोर लेआउट, गेट और प्लेटफ़ॉर्म के सटीक निर्देशांक अभी डेटासेट में नहीं हैं। कृपया फोटो बोर्ड पढ़ें या स्टाफ मदद कार्ड उपयोग करें।',
      zoomInLabel: 'ज़ूम बढ़ाएं',
      zoomOutLabel: 'ज़ूम घटाएं',
      resetZoomLabel: 'रीसेट',
      noCoordinatesOnFloor: 'नक्शे पर दिखाने के लिए सटीक निर्देशांक उपलब्ध नहीं हैं।',
      legendStart: 'शुरुआत',
      legendDestination: 'मंज़िल',
      stepFreeBadge: 'बिना सीढ़ी रास्ता सत्यापित',
      mayIncludeStairsBadge: 'सीढ़ियां हो सकती हैं',
      distanceUnverified: 'दूरी उपलब्ध नहीं',
      readAllBtn: 'सभी निर्देश सुनें',
      stepWord: 'कदम',
      prevStepBtn: 'पिछला कदम',
      nextStepBtn: 'अगला कदम',
      restartBtn: 'फिर शुरू करें',
      aiAssistTitle: 'इस रास्ते को आसान शब्दों में पूछें (AI)',
      aiAssistPlaceholder: 'जैसे: इसे सरल हिन्दी में समझाएं',
      aiAssistBtn: 'AI मदद लें',
      facilitiesTitle: 'स्टेशन की दर्ज सुविधाएं',
      liveLiftWarning: 'लिफ़्ट अभी चालू है या नहीं, कृपया स्टेशन स्टाफ से पुष्टि करें।',
      facilityDocumented: 'दर्ज है',
      facilityUnavailable: 'उपलब्ध / पुष्टि नहीं',
      qrSectionTitle: 'QR कोड से शुरुआत (तैयार सिस्टम)',
      qrHonestyNotice: 'सत्यापित स्टेशन QR स्टिकर और स्कैनर जुड़ने पर लाइव स्कैन चलेगा। नीचे QR टेक्स्ट जांच सकते हैं।',
      qrValidateBtn: 'QR जांचें',
      qrResolvedPrefix: 'QR मिला',
    },
    quickToolbar: {
      toolbarLabel: 'सुलभता त्वरित बटन',
      toggleBtn: 'सुलभता टूल्स',
      readAloudBtn: 'बोलकर सुनाएं',
      pauseBtn: 'रोकें',
      resumeBtn: 'जारी रखें',
      repeatBtn: 'दोबारा सुनें',
      largeTextBtn: 'बड़े अक्षर',
      largeTextShort: 'बड़े अक्षर',
      highContrastBtn: 'हाई कॉन्ट्रास्ट',
      highContrastShort: 'कॉन्ट्रास्ट',
      simpleModeBtn: 'सरल मोड',
      simpleModeShort: 'सरल मोड',
      visualGuidanceBtn: 'फ़ोटो बोर्ड मदद',
    },
    emergencyPage: {
      badge: 'आपातकालीन और तत्काल सुरक्षा',
      title: 'आपातकालीन मदद (Emergency Help)',
      subtitle: 'मेट्रो स्टेशन में तत्काल स्थितियों के लिए स्पष्ट सुरक्षा कदम और आधिकारिक संपर्क।',
      topBannerUrgent: 'जान को खतरा, गंभीर बीमारी या आग की स्थिति में तुरंत 112 पर कॉल करें या नजदीकी स्टेशन स्टाफ़ को बताएं।',
      contactsTitle: 'सत्यापित आपातकालीन संपर्क और स्टाफ़ सहायता',
      callBtnPrefix: 'कॉल करें',
      confirmCallTitle: 'फ़ोन कॉल की पुष्टि करें',
      confirmCallBody: 'क्या आप राष्ट्रीय आपातकालीन हेल्पलाइन 112 (पुलिस, अग्निशमन, एम्बुलेंस) डायल करने के लिए फ़ोन ऐप खोलना चाहते हैं?',
      confirmCallProceedBtn: 'हाँ, अभी 112 पर कॉल करें',
      cancelBtn: 'रद्द करें',
      unverifiedPhoneLabel: 'सीधा फ़ोन नंबर यहाँ उपलब्ध नहीं है — नजदीकी मेट्रो स्टाफ़ से बात करें',
      categoriesTitle: 'अभी क्या हुआ है?',
      selectCategoryBtn: 'मदद के कदम देखें',
      categories: {
        medical_help: {
          label: 'चिकित्सा सहायता',
          description: 'गंभीर बीमारी, तबीयत खराब लगना, गिरना या चोट लगना।',
        },
        personal_safety: {
          label: 'व्यक्तिगत सुरक्षा',
          description: 'उत्पीड़न, धमकी या असुरक्षित महसूस होना।',
        },
        lost_child: {
          label: 'खोया बच्चा / बिछड़ा व्यक्ति',
          description: 'स्टेशन पर बच्चा या परिवार का सदस्य बिछड़ जाना।',
        },
        lost_belongings: {
          label: 'खोया हुआ सामान',
          description: 'बैग, बटुआ, फ़ोन या सामान गुम होना।',
        },
        fire_smoke: {
          label: 'आग या धुआं',
          description: 'धुआं, आग की लपटें, जलने की गंध या निकासी चेतावनी।',
        },
        suspicious_item: {
          label: 'संदिग्ध वस्तु',
          description: 'लावारिस बैग, पैकेट या संदिग्ध गतिविधि।',
        },
        accessibility_assistance: {
          label: 'सुगम्यता सहायता',
          description: 'तत्काल व्हीलचेयर मदद या लिफ़्ट में फंस जाना।',
        },
        other_emergency: {
          label: 'अन्य आपातकाल',
          description: 'स्टेशन के भीतर कोई अन्य तत्काल सुरक्षा समस्या।',
        },
      },
      medicalSubLabel: 'सटीक स्थिति चुनें:',
      situations: {
        medical_emergency: { label: 'चिकित्सा आपातकाल' },
        feeling_unwell: { label: 'तबीयत ठीक नहीं है' },
        injury_fall: { label: 'चोट लगना या गिरना' },
        lost_child: { label: 'खोया बच्चा / व्यक्ति' },
        lost_belongings: { label: 'खोया सामान' },
        personal_safety: { label: 'व्यक्तिगत सुरक्षा / उत्पीड़न' },
        fire_smoke: { label: 'आग या धुआं' },
        suspicious_item: { label: 'संदिग्ध / लावारिस वस्तु' },
        accessibility_emergency: { label: 'सुगम्यता आपातकाल' },
        other_emergency: { label: 'अन्य तत्काल स्थिति' },
      },
      guidanceTitlePrefix: 'तत्काल सुरक्षा कदम',
      doNotTitle: 'महत्वपूर्ण सावधानियाँ (ऐसा न करें)',
      readAloudBtn: 'कदम बोलकर सुनाएं',
      stopVoiceBtn: 'आवाज़ रोकें',
      backToCategoriesBtn: 'मुख्य श्रेणियों पर लौटें',
      quickAskTitle: 'या लिखकर / बोलकर बताएं कि क्या हुआ',
      quickAskPlaceholder: 'जैसे: "कोई गिर गया है" या "स्टेशन पर धुआं दिख रहा है"',
      quickAskBtn: 'स्थिति पहचानें और कदम देखें',
      quickAskAnalyzing: 'सुरक्षा मार्गदर्शन जांच रहे हैं…',
      quickAskOfflineNote: 'ऑफ़लाइन सत्यापित सुरक्षा नियम उपयोग हो रहे हैं (इंटरनेट ज़रूरी नहीं)।',
      stationSectionTitle: 'स्टेशन जानकारी',
      unknownStationLabel: 'मुझे वर्तमान स्टेशन का नाम नहीं पता',
      stationOperationalLabel: 'स्टेशन स्थिति',
      stationLinesLabel: 'मेट्रो लाइन',
      stationAccessibilityLabel: 'स्टेशन की दर्ज सुविधाएं',
      openIndoorGuideBtn: 'इनडोर स्टेशन गाइड खोलें',
      reportTitle: 'वैकल्पिक सुरक्षा / आपातकालीन रिपोर्ट',
      privacyNotice: 'गोपनीयता और सुरक्षा सूचना: सुरक्षित होने पर केवल न्यूनतम विवरण दें। संवेदनशील व्यक्तिगत जानकारी न लिखें। फ़ॉर्म भरना वैकल्पिक है।',
      descriptionLabel: 'संक्षिप्त विवरण (वैकल्पिक)',
      descriptionPlaceholder: 'क्या हुआ या आप कहाँ हैं (प्लेटफ़ॉर्म, गेट, कोच) संक्षेप में लिखें…',
      immediateNeedLabel: 'अभी तत्काल मानवीय सहायता की आवश्यकता है',
      optionalContactLabel: 'वैकल्पिक संपर्क विवरण (केवल ज़रूरी होने पर)',
      optionalContactPlaceholder: 'वैकल्पिक — खाली छोड़ सकते हैं',
      submitReportBtn: 'रिपोर्ट सबमिट करें',
      submittingBtn: 'भेजा जा रहा है…',
      reportSuccessTitle: 'घटना रिपोर्ट दर्ज हो गई',
      reportReferencePrefix: 'संदर्भ आईडी',
      reportNotDispatchedNote: 'नोट: ऐप से भेजी रिपोर्ट से स्टाफ़ को ऑटोमैटिक अलर्ट नहीं जाता। कृपया सीधे नजदीकी स्टाफ़ को बताएं या 112 पर कॉल करें।',
      reportOfflineDisabled: 'आप ऑफ़लाइन हैं — ऑनलाइन रिपोर्ट अभी नहीं भेजी जा सकती। कृपया 112 पर कॉल करें या नजदीकी स्टेशन स्टाफ़ से मिलें।',
    },
  },
};
