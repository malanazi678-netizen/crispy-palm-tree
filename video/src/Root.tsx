import React from 'react';
import {Composition} from 'remotion';
import {HelloWorld} from './HelloWorld';
import {CHAT_AD_DURATION, ChatAd} from './rafeeq/ChatAd';
import {RAFEEQ_DURATION, RafeeqSupply2} from './rafeeq/RafeeqSupply2';

export const RemotionRoot: React.FC = () => {
	return (
		<>
		<Composition id="RafeeqChat" component={ChatAd} durationInFrames={CHAT_AD_DURATION} fps={30} width={1080} height={1920} />
		<Composition
			id="RafeeqSupply2"
			component={RafeeqSupply2}
			durationInFrames={RAFEEQ_DURATION}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="HelloWorld"
			component={HelloWorld}
			durationInFrames={90}
			fps={30}
			width={1080}
			height={1920}
			defaultProps={{title: 'مرحباً من Remotion'}}
		/>
		</>
	);
};
