/*
 * Copyright 2021 ALE International
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify, merge,
 * publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons
 * to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
 * BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

import { RestService } from './rest-service';
import UtilUri from '../util/util-uri';
import { HttpContent } from '../util/http-content';
import { ForwardCondition } from '../../types/routing/forward-condition';
import { OverflowCondition } from '../../types/routing/overflow-condition';
import {
    DndStateJson,
    ForwardRouteJson,
    OverflowRouteJson,
    RoutingCapabilitiesJson,
    RoutingStateJson,
} from '../types/routing/routing-types';
import { DndState } from '../../types/routing/dnd-state';
import { Forward } from '../../types/routing/forward';
import { Overflow } from '../../types/routing/overflow';
import { RoutingCapabilities } from '../../types/routing/routing-capabilities';
import { RoutingState } from '../../types/routing/routing-state';
import { IHttpClient } from '../util/IHttpClient';
import { Logger } from '../util/logger';
import { LogLevel } from '../../log-level';

/** @internal */
export default class RoutingRest extends RestService {
    #logger = Logger.create('RoutingRest');

    constructor(uri: string, httpClient: IHttpClient) {
        super(uri, httpClient);
    }

    async activateDnd(loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`activateDnd loginName=${loginName}`);
        }

        let uriPost = UtilUri.appendPath(this._uri, 'dnd');
        if (loginName) {
            uriPost = UtilUri.appendQuery(uriPost, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.post(uriPost);
        return httpResponse.isSuccessStatusCode();
    }

    async cancelDnd(loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`cancelDnd loginName=${loginName}`);
        }

        let uriDelete = UtilUri.appendPath(this._uri, 'dnd');
        if (loginName) {
            uriDelete = UtilUri.appendQuery(uriDelete, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.delete(uriDelete);
        return httpResponse.isSuccessStatusCode();
    }

    async getDndState(loginName: string | null): Promise<DndState | null> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`getDndState loginName=${loginName}`);
        }

        let uriGet = UtilUri.appendPath(this._uri, 'dnd');
        if (loginName) {
            uriGet = UtilUri.appendQuery(uriGet, 'loginName', loginName);
        }

        const _json = this.getResult<DndStateJson>(await this._httpClient.get(uriGet));
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`getDndState result={}`, _json);
        }

        if (_json == null) return null;
        return DndState.fromJson(_json);
    }

    async getCapabilities(loginName: string | null): Promise<RoutingCapabilities | null> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`getCapabilities loginName=${loginName}`);
        }

        let uriGet = this._uri;
        if (loginName) {
            uriGet = UtilUri.appendQuery(uriGet, 'loginName', loginName);
        }

        const _json = this.getResult<RoutingCapabilitiesJson>(await this._httpClient.get(uriGet));
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`getCapabilities result={}`, _json);
        }

        if (_json == null) return null;
        return RoutingCapabilities.fromJson(_json);
    }

    async cancelForward(loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`cancelForward loginName=${loginName}`);
        }

        let uriDelete = UtilUri.appendPath(this._uri, 'forwardroute');
        if (loginName) {
            uriDelete = UtilUri.appendQuery(uriDelete, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.delete(uriDelete);
        return httpResponse.isSuccessStatusCode();
    }

    async getForward(loginName: string | null): Promise<Forward | null> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`getForward loginName=${loginName}`);
        }

        let uriGet = UtilUri.appendPath(this._uri, 'forwardroute');
        if (loginName) {
            uriGet = UtilUri.appendQuery(uriGet, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.get(uriGet);
        const _json = httpResponse.response;

        if (httpResponse.isSuccessStatusCode()) {
            if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
                this.#logger.debug(`getForward result={}`, _json);
            }

            if (_json.length === 0) {
                return Forward.fromJson(null);
            } 
            else {
                const forwardRoute: ForwardRouteJson = JSON.parse(_json);
                return Forward.fromJson(forwardRoute);
            }
        } 
        else {
            return null;
        }
    }

    async forwardOnVoiceMail(condition: ForwardCondition, loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`forwardOnVoiceMail condition={}, loginName={}`, condition, loginName);
        }

        let uriPost = UtilUri.appendPath(this._uri, 'forwardroute');
        if (loginName) {
            uriPost = UtilUri.appendQuery(uriPost, 'loginName', loginName);
        }

        const _forward = Forward.onVoiceMail(condition);
        let json = JSON.stringify({
            forwardRoute: _forward.toJson(),
        });
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`forwardOnVoiceMail request=${json}`);
        }

        const httpResponse = await this._httpClient.post(uriPost, new HttpContent(json));
        return httpResponse.isSuccessStatusCode();
    }

    async forwardOnNumber(number: string, condition: ForwardCondition, loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`forwardOnNumber number={}, condition={}, loginName={}`, number, condition, loginName);
        }

        let uriPost = UtilUri.appendPath(this._uri, 'forwardroute');
        if (loginName) {
            uriPost = UtilUri.appendQuery(uriPost, 'loginName', loginName);
        }

        const _forward = Forward.onNumber(number, condition);

        const json = JSON.stringify({
            forwardRoute: _forward.toJson(),
        });
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`forwardOnNumber request=${json}`);
        }

        const httpResponse = await this._httpClient.post(uriPost, new HttpContent(json));
        return httpResponse.isSuccessStatusCode();
    }

    async overflowOnVoiceMail(condition: OverflowCondition, loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`overflowOnVoiceMail condition={}, loginName={}`, condition, loginName);
        }

        let uriPost = UtilUri.appendPath(this._uri, 'overflowroute');
        if (loginName) {
            uriPost = UtilUri.appendQuery(uriPost, 'loginName', loginName);
        }

        const _overflow = Overflow.onVoiceMail(condition);

        const json = JSON.stringify({
            overflowRoutes: _overflow.toJson(),
        });
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`overflowOnVoiceMail request=${json}`);
        }

        const httpResponse = await this._httpClient.post(uriPost, new HttpContent(json));
        return httpResponse.isSuccessStatusCode();
    }

    async getOverflow(loginName: string | null): Promise<Overflow | null> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`getOverflow loginName=${loginName}`);
        }

        let uriGet = UtilUri.appendPath(this._uri, 'overflowroute');
        if (loginName) {
            uriGet = UtilUri.appendQuery(uriGet, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.get(uriGet);
        const _json = httpResponse.response;

        if (httpResponse.isSuccessStatusCode()) {
            if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
                this.#logger.debug(`getOverflow result={}`, _json);
            }

            if (_json.length === 0) {
                return Overflow.fromJson(null);
            } 
            else {
                const _overflowRouteJson: OverflowRouteJson = JSON.parse(_json);
                return Overflow.fromJson(_overflowRouteJson);
            }
        } 
        else {
            return null;
        }
    }

    async cancelOverflow(loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`cancelOverflow loginName=${loginName}`);
        }

        let uriDelete = UtilUri.appendPath(this._uri, 'overflowroute');
        if (loginName) {
            uriDelete = UtilUri.appendQuery(uriDelete, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.delete(uriDelete);
        return httpResponse.isSuccessStatusCode();
    }

    async setRemoteExtensionActivation(active: boolean, loginName: string | null): Promise<boolean> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`setRemoteExtensionActivation active=${active}, loginName=${loginName}`);
        }

        let uriPost = this._uri;
        if (loginName) {
            uriPost = UtilUri.appendQuery(uriPost, 'loginName', loginName);
        }

        const json = JSON.stringify({
            presentationRoutes: [
                {
                    destinations: [
                        {
                            type: 'MOBILE',
                            selected: active,
                        },
                    ],
                },
            ],
        });
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`setRemoteExtensionActivation request=${json}`);
        }

        const httpResponse = await this._httpClient.post(uriPost, new HttpContent(json));
        return httpResponse.isSuccessStatusCode();
    }

    async getRoutingState(loginName: string | null): Promise<RoutingState | null> {
        if (this.#logger.isLevelEnabled(LogLevel.INFO)) { 
            this.#logger.info(`getRoutingState loginName=${loginName}`);
        }

        let uriGet = UtilUri.appendPath(this._uri, 'state');
        if (loginName) {
            uriGet = UtilUri.appendQuery(uriGet, 'loginName', loginName);
        }

        const _json = this.getResult<RoutingStateJson>(await this._httpClient.get(uriGet));
        if (this.#logger.isLevelEnabled(LogLevel.DEBUG)) { 
            this.#logger.debug(`getForward result={}`, _json);
        }

        if (!_json) return null;
        return RoutingState.fromJson(_json);
    }

    async requestSnapshot(loginName: string | null): Promise<boolean> {
        let uriPost = UtilUri.appendPath(this._uri, 'state/snapshot');
        if (loginName) {
            uriPost = UtilUri.appendQuery(uriPost, 'loginName', loginName);
        }

        const httpResponse = await this._httpClient.post(uriPost);
        return httpResponse.isSuccessStatusCode();
    }
}
