import { useNavigation } from '@react-navigation/native';
import { useAtomValue } from 'jotai';

import { Section } from '@/components/ui/Section';
import { config } from '@/core/config';
import {
    LOCALE_NAMES,
    localeAtom,
    setLocale,
    SUPPORTED_LOCALES,
    useT,
} from '@/i18n';

import {
    ActionRow,
    ChoiceRow,
    ControlledChoiceRow,
    SwitchRow,
} from './SettingRows';

/**
 * 界面分区：外观入口 + 语言 + 正在播放页的呈现偏好
 * 语言是单选而不是开面板：选项只有三档，尾部直接给出当前语言比再进一层更省一步
 */
export function InterfaceSection() {
    const t = useT();
    const navigation = useNavigation();
    // 订阅 locale：既驱动 t() 的重取，也给语言行取当前语言名
    const locale = useAtomValue(localeAtom);
    return (
        <Section title={t('settings.interface.section')}>
            <ActionRow
                label={t('appearance.title')}
                onPress={() => navigation.navigate('Appearance')}
            />
            <ControlledChoiceRow
                label={t('settings.interface.language')}
                options={SUPPORTED_LOCALES.map(item => ({
                    value: item,
                    label: LOCALE_NAMES[item],
                }))}
                value={locale}
                onChange={next => {
                    // 先落库再切换：写失败时当前会话仍是旧语言，与重启后一致
                    config.set('app.language', next);
                    setLocale(next);
                }}
            />
            <ChoiceRow
                configKey="musicDetail.defaultView"
                label={t('settings.interface.defaultView')}
                options={[
                    {
                        value: 'cover',
                        label: t('settings.interface.defaultViewOption.cover'),
                    },
                    {
                        value: 'lyric',
                        label: t('settings.interface.defaultViewOption.lyric'),
                    },
                ]}
            />
            <SwitchRow
                configKey="basic.musicDetailAwake"
                label={t('settings.interface.keepScreenAwake')}
            />
        </Section>
    );
}
