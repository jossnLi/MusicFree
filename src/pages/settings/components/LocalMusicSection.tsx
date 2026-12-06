import { useNavigation } from '@react-navigation/native';

import { Section } from '@/components/ui/Section';
import { useT } from '@/i18n';

import { ActionRow } from './SettingRows';

/** 本地音乐分区：扫描范围与过滤规则住在独立页，这里只留入口 */
export function LocalMusicSection() {
    const t = useT();
    const navigation = useNavigation();
    return (
        <Section title={t('settings.localMusic.section')}>
            <ActionRow
                label={t('scanSettings.title')}
                onPress={() => navigation.navigate('ScanSettings')}
            />
        </Section>
    );
}
