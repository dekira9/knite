import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import {
  useNavigation,
  useFocusEffect,
  NavigationProp,
  ParamListBase,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import i18n from '@/utils/translations';
import introState from '@/state/introState';
import rowCounterState from '@/state/rowCounterState';
import { deleteProjectWithCounter } from '@/state/knitPlanProjectSync';
import { planProgressText } from '@/screens/counter/listParts/CounterCard';
import { observer } from 'mobx-react-lite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import { setMyProjectsTabActive } from '@/navigation/myProjectsTabActive';
import { track } from '@/utils/analytics';
import {
  openSavedProject,
  projectMetaLabel,
  projectStopText,
  type SavedProjectState,
} from './savedProjectActions';

export default observer(function MyProjects() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const insets = useSafeAreaInsets();
  const [projectNameDrafts, setProjectNameDrafts] = React.useState<
    Record<string, string>
  >({});

  useFocusEffect(
    React.useCallback(() => {
      setMyProjectsTabActive(true);
      return () => setMyProjectsTabActive(false);
    }, []),
  );

  const beginNewProject = () => {
    introState.prepareStyleChoice('custom');
    track('flow_started', { mode: 'custom', source: 'projects' });
    navigation.navigate('ChooseStyle');
  };

  const handleOpenProject = (id: string) =>
    openSavedProject(navigation, id, 'MyProjects');

  const handleDeleteProject = (id: string) => {
    const hasCounter = rowCounterState.findPlanCounterByProject(id) != null;
    const message = hasCounter
      ? i18n.t('deleteProjectWithCounterConfirm')
      : i18n.t('deleteProjectConfirm');
    Alert.alert(i18n.t('deleteProject'), message, [
      { text: i18n.t('cancel'), style: 'cancel' },
      {
        text: i18n.t('deleteProject'),
        style: 'destructive',
        onPress: () => {
          deleteProjectWithCounter(id);
          track('project_deleted', { with_counter: hasCounter });
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
    >
      <StatusBar style="dark" />

      <Text style={styles.title}>{i18n.t('myProjects')}</Text>

      <TouchableOpacity
        style={styles.createButton}
        onPress={beginNewProject}
      >
        <Text style={styles.createButtonText}>{i18n.t('createNewProject')}</Text>
      </TouchableOpacity>

      <View style={styles.savedSection}>
        {introState.savedProjects.length === 0 ? (
          <Text style={styles.emptyProjects}>{i18n.t('emptyProjects')}</Text>
        ) : (
          introState.savedProjects.map((project) => {
            const state = project.state as SavedProjectState;
            const draftValue = projectNameDrafts[project.id];
            const projectNameValue =
              draftValue !== undefined ? draftValue : state.projectName ?? '';
            const planCounter = rowCounterState.findPlanCounterByProject(project.id);
            const planProgress = planCounter ? planProgressText(planCounter.id) : null;
            // The plan counter already shows the row; the chart stop would repeat it.
            const stopText = planCounter ? null : projectStopText(state);
            return (
              <View key={project.id} style={styles.savedProjectRow}>
                <View style={styles.savedProjectButton}>
                  <TextInput
                    style={styles.projectNameInput}
                    value={projectNameValue}
                    onChangeText={(t) =>
                      setProjectNameDrafts((prev) => ({
                        ...prev,
                        [project.id]: t,
                      }))
                    }
                    onEndEditing={() => {
                      introState.renameProject(project.id, projectNameValue);
                      setProjectNameDrafts((prev) => {
                        const next = { ...prev };
                        delete next[project.id];
                        return next;
                      });
                    }}
                    placeholder={i18n.t('projectNamePlaceholder')}
                    placeholderTextColor="#9CA3AF"
                  />

                  <TouchableOpacity
                    style={styles.savedProjectOpenButton}
                    onPress={() => handleOpenProject(project.id)}
                  >
                    <Text style={styles.savedProjectMeta}>
                      {projectMetaLabel(state)}
                    </Text>
                    {stopText ? (
                      <Text style={styles.savedProjectStopText}>{stopText}</Text>
                    ) : null}
                  </TouchableOpacity>

                  {planCounter ? (
                    <TouchableOpacity
                      style={styles.continueButton}
                      onPress={() => {
                        track('continue_knitting_tapped', { source: 'project_card' });
                        navigation.navigate('Counter', { counterId: planCounter.id });
                      }}
                      accessibilityRole="button"
                    >
                      {planProgress ? (
                        <Text
                          style={styles.continueProgress}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                        >
                          {planProgress.title
                            ? `${planProgress.title} · ${planProgress.rowLabel}`
                            : planProgress.rowLabel}
                        </Text>
                      ) : null}
                      <Text style={styles.continueButtonText}>
                        {i18n.t('homeContinueKnitting')}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <TouchableOpacity
                  style={styles.deleteProjectButton}
                  onPress={() => handleDeleteProject(project.id)}
                  accessibilityLabel={i18n.t('deleteProject')}
                >
                  <Text style={styles.deleteProjectText}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  createButton: {
    width: '100%',
    backgroundColor: Colors.light.tint,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  savedSection: {
    width: '100%',
    marginTop: 28,
  },
  emptyProjects: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  savedProjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  savedProjectButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e6ddd0',
  },
  savedProjectOpenButton: {
    marginTop: 10,
  },
  projectNameInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    color: '#11181C',
  },
  deleteProjectButton: {
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e6ddd0',
  },
  deleteProjectText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#888',
  },
  savedProjectMeta: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
  },
  continueButton: {
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: Colors.light.tint,
    alignItems: 'center',
  },
  continueProgress: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 2,
  },
  continueButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  savedProjectStopText: {
    marginTop: 4,
    fontSize: 13,
    color: Colors.light.tint,
    fontWeight: '500',
  },
});
