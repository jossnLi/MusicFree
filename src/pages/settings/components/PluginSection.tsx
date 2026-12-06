import { useNavigation } from '@react-navigation/native';

import { Section } from '@/components/ui/Section';
import { useT } from '@/i18n';

import { ActionRow, SwitchRow } from './SettingRows';

/**
 * 插件分区：顶部是装卸 / 订阅源两个管理入口，下面是插件的全局偏好
 * 两道版本闸各管各的：一道管插件自身版本的新旧，一道管插件声明的 App 兼容范围
 */
export function PluginSection() {
    const t = useT();
    const navigation = useNavigation();
    return (
        <Section title={t('settings.plugin.section')}>
            <ActionRow
                label={t('pluginManager.title')}
                onPress={() => navigation.navigate('PluginManager')}
            />
            <ActionRow
                label={t('pluginSubscriptions.title')}
                onPress={() => navigation.navigate('PluginSubscriptions')}
            />
            <SwitchRow
                configKey="basic.autoUpdatePlugin"
                label={t('settings.plugin.autoUpdate')}
                description={t('settings.plugin.autoUpdateHint')}
            />
            <SwitchRow
                configKey="basic.notCheckPluginVersion"
                label={t('settings.plugin.allowDowngrade')}
                description={t('settings.plugin.allowDowngradeHint')}
            />
            <SwitchRow
                configKey="plugin.ignoreAppVersion"
                label={t('settings.plugin.ignoreAppVersion')}
                description={t('settings.plugin.ignoreAppVersionHint')}
            />
        </Section>
    );
}
