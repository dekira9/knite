import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  useNavigation,
  NavigationProp,
  ParamListBase,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import i18n from '@/utils/translations';
import rowCounterState from '@/state/rowCounterState';
import { isStandaloneCounter } from '@/state/knitPlanProjectSync';
import { Colors } from '@/constants/Colors';
import { track } from '@/utils/analytics';
import { CounterCard } from './listParts/CounterCard';

/**
 * Counter tab root (route `Counters`): the knitter's own counters, not tied to a
 * sweater. Plan counters of saved sweaters are opened from their project card.
 */
export default observer(function CountersListScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const insets = useSafeAreaInsets();
  const bottomPad = 56 + Math.max(insets.bottom, 8) + 10;
  const counters = rowCounterState.sortedCounters.filter(isStandaloneCounter);
  // Tab root: canGoBack() would also see the tab history, so look at this stack only.
  const canGoBack = (navigation.getState()?.index ?? 0) > 0;

  const handleNewCounter = () => {
    // Number by all counters, so a new one does not repeat a name hidden in Projects.
    const name = i18n.t('rowCounterDefaultName', {
      n: rowCounterState.counters.length + 1,
    });
    const id = rowCounterState.addCounter(name);
    track('counter_created', { source: 'counters_tab' });
    navigation.navigate('Counter', { counterId: id });
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
    >
      <StatusBar style="dark" />

      <View style={styles.headerRow}>
        {canGoBack ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessibilityLabel={i18n.t('goBack')}
          >
            <Ionicons name="chevron-back" size={28} color={Colors.light.tint} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
        <Text style={styles.title}>{i18n.t('rowCountersTitle')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <TouchableOpacity style={styles.createButton} onPress={handleNewCounter}>
        <Text style={styles.createButtonText}>{i18n.t('rowCounterNew')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.shapeButton}
        onPress={() => navigation.navigate('ShapeCounterInput')}
      >
        <Text style={styles.shapeButtonText}>{i18n.t('shapeCounterNew')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.shapeButton}
        onPress={() => navigation.navigate('StepsCounterInput')}
      >
        <Text style={styles.shapeButtonText}>{i18n.t('stepsCounterNew')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.shapeButton}
        onPress={() => navigation.navigate('SleeveCounterInput')}
      >
        <Text style={styles.shapeButtonText}>{i18n.t('sleeveCounterNew')}</Text>
      </TouchableOpacity>

      <View style={styles.listSection}>
        {counters.length === 0 ? (
          <Text style={styles.emptyText}>{i18n.t('rowCountersEmpty')}</Text>
        ) : (
          counters.map((counter) => (
            <CounterCard
              key={counter.id}
              counter={counter}
              onPress={() =>
                navigation.navigate('Counter', { counterId: counter.id })
              }
            />
          ))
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
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  backButton: {
    padding: 4,
    marginRight: 4,
  },
  headerSpacer: {
    width: 36,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: 'bold',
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
  shapeButton: {
    width: '100%',
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.light.tint,
    alignItems: 'center',
  },
  shapeButtonText: {
    color: Colors.light.tint,
    fontSize: 17,
    fontWeight: '600',
  },
  listSection: {
    width: '100%',
    marginTop: 28,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 20,
  },
});
