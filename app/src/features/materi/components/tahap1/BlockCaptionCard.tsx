import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { ReceiverMode, getDiagramConfig, getDiagramNode } from './tahap1Data';

interface BlockCaptionCardProps {
  mode: ReceiverMode;
  activeIndex: number;
}

export function BlockCaptionCard({ mode, activeIndex }: BlockCaptionCardProps) {
  const cfg = getDiagramConfig(mode);
  const node = getDiagramNode(mode, activeIndex);
  const caption = cfg.captions[node.id] ?? {
    title: node.t,
    desc: node.s,
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.stepBadgeText}>
          {activeIndex + 1}/{cfg.nodes.length}
        </Text>
        <Text style={styles.title}>{caption.title}</Text>
      </View>
      <Text style={styles.description}>{caption.desc}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#eefce6',
    borderRadius: 14,
    padding: 14,
    minHeight: 88,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginBottom: 6,
  },
  stepBadgeText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
    color: '#246303',
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  description: {
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
});
