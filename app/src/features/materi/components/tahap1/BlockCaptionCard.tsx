import React from 'react';
import { View, StyleSheet } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DIAGRAM_NODES, NODE_CAPTIONS, getDiagramNode } from './tahap1Data';

interface BlockCaptionCardProps {
  activeIndex: number;
}

export function BlockCaptionCard({ activeIndex }: BlockCaptionCardProps) {
  const node = getDiagramNode(activeIndex);
  const caption = NODE_CAPTIONS[node.id] || {
    title: node.t,
    desc: node.s,
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.stepBadge}>
          <Text style={styles.stepBadgeText}>
            {activeIndex + 1}/{DIAGRAM_NODES.length}
          </Text>
        </View>
        <Text style={styles.title}>{caption.title}</Text>
      </View>
      <Text style={styles.description}>{caption.desc}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#eefce6',
    borderRadius: 12,
    padding: 16,
    minHeight: 88,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  stepBadge: {
    paddingTop: 2,
  },
  stepBadgeText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: '700',
    color: '#246303',
  },
  title: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: tokens.colors.textSecondary,
  },
});
