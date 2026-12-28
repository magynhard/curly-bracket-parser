declare namespace CurlyBracketParser {
    type UnresolvedVarsMode = 'throw' | 'keep' | 'replace';

    interface ParseOptions {
        unresolved_vars?: UnresolvedVarsMode;
        replace_pattern?: string;
    }

    interface ParseFileOptions extends ParseOptions {
        success?: ((parsed: string) => void) | null;
        write?: boolean;
    }

    interface RegisterFilterOptions {
        raise_on_exist?: boolean;
        overwrite?: boolean;
    }

    interface RegisterDefaultVarOptions {
        overwrite?: boolean;
    }

    interface DecodedVariable {
        name: string;
        filter: string | null;
    }

    type FilterFunction = (value: any) => any;
    type DefaultVarFunction = () => any;
    type VariablesMap = Record<string, any>;
}

/**
 * CurlyBracketParser
 *
 * Parse variables with curly brackets within templates/strings or files.
 * Use filters for special cases.
 */
declare class CurlyBracketParser {
    static registered_filters: Record<string, CurlyBracketParser.FilterFunction>;
    static registered_default_vars: Record<string, CurlyBracketParser.DefaultVarFunction>;
    static VARIABLE_DECODER_REGEX: RegExp;
    static VARIABLE_REGEX: RegExp;
    static VALID_DEFAULT_FILTERS: () => string[];

    /**
     * Get the version of the used library.
     *
     * @example
     * CurlyBracketParser.getVersion(); // => "1.4.0"
     */
    static getVersion(): string;

    /**
     * Parse given string and replace the included variables by the given variables.
     *
     * @example
     * CurlyBracketParser.parse('Hello {{name}}!', { name: 'World' }); // => "Hello World!"
     */
    static parse(
        string: string,
        variables?: CurlyBracketParser.VariablesMap | null,
        options?: CurlyBracketParser.ParseOptions | CurlyBracketParser.UnresolvedVarsMode | null
    ): string;

    /**
     * Parse given file content and replace the included variables by the given variables.
     *
     * @example
     * CurlyBracketParser.parseFile('./template.txt', { title: 'Welcome' }); // => "Hello Welcome"
     */
    static parseFile(
        path: string,
        variables?: CurlyBracketParser.VariablesMap | null,
        options?: CurlyBracketParser.ParseFileOptions | CurlyBracketParser.UnresolvedVarsMode | null
    ): string | null;

    /**
     * Parse given file content and write the parsed result back into the file (Node.js only).
     *
     * @example
     * CurlyBracketParser.parseFileWrite('./template.txt', { title: 'Welcome' }); // => "Hello Welcome"
     */
    static parseFileWrite(
        path: string,
        variables?: CurlyBracketParser.VariablesMap | null,
        options?: CurlyBracketParser.ParseOptions | CurlyBracketParser.UnresolvedVarsMode | null
    ): string;

    /**
     * Register a custom filter function.
     *
     * @example
     * CurlyBracketParser.registerFilter('shout', (val) => String(val).toUpperCase() + '!');
     */
    static registerFilter(
        name: string,
        filter_function: CurlyBracketParser.FilterFunction,
        options?: CurlyBracketParser.RegisterFilterOptions | null
    ): void;

    /**
     * Unregister / remove a previously registered custom filter.
     *
     * @example
     * CurlyBracketParser.unregisterFilter('shout'); // => true
     */
    static unregisterFilter(name: string): boolean;

    /**
     * Process the given value with the given filter.
     *
     * @example
     * CurlyBracketParser.processFilter('snake_case', 'HelloWorld'); // => "hello_world"
     */
    static processFilter(name: string, value: any): any;

    /**
     * Retrieve deduplicated array with valid filter names.
     *
     * @example
     * CurlyBracketParser.validFilters().includes('snake_case'); // => true
     */
    static validFilters(): string[];

    /**
     * Check if a given filter name is valid (case-insensitive for built-in LuckyCase filters).
     *
     * @example
     * CurlyBracketParser.isValidFilter('Snake_Case'); // => true
     */
    static isValidFilter(name: string): boolean;

    /**
     * Register a default variable callback evaluated automatically when not overridden by `variables`.
     *
     * @example
     * CurlyBracketParser.registerDefaultVar('app_version', () => '1.0.0');
     */
    static registerDefaultVar(
        name: string,
        var_function: CurlyBracketParser.DefaultVarFunction,
        options?: CurlyBracketParser.RegisterDefaultVarOptions | null
    ): CurlyBracketParser.DefaultVarFunction;

    /**
     * Return the current value of a registered default variable.
     *
     * @example
     * CurlyBracketParser.processDefaultVar('app_version'); // => "1.0.0"
     */
    static processDefaultVar(name: string): any;

    /**
     * Unregister / remove an existing default variable.
     *
     * @example
     * CurlyBracketParser.unregisterDefaultVar('app_version'); // => true
     */
    static unregisterDefaultVar(name: string): boolean;

    /**
     * Return an array of registered default variable names.
     *
     * @example
     * CurlyBracketParser.registeredDefaultVars(); // => ["app_version"]
     */
    static registeredDefaultVars(): string[];

    /**
     * Check if the given variable is a registered default variable.
     *
     * @example
     * CurlyBracketParser.isRegisteredDefaultVar('app_version'); // => true
     */
    static isRegisteredDefaultVar(name: string): boolean;

    /**
     * Return an object containing separated `name` and `filter` of a single variable token.
     *
     * @example
     * CurlyBracketParser.decodeVariable('{{var_name|filter_name}}'); // => { name: 'var_name', filter: 'filter_name' }
     */
    static decodeVariable(variable: string): CurlyBracketParser.DecodedVariable | undefined;

    /**
     * Scan the given string for variables matching `{{var|optional_filter}}`.
     *
     * @example
     * CurlyBracketParser.decodedVariables('The {{my_var|my_filter}} is here'); // => [{ name: 'my_var', filter: 'my_filter' }]
     */
    static decodedVariables(string: string): CurlyBracketParser.DecodedVariable[];

    /**
     * Scan the given string for raw variable tokens matching `{{...}}`.
     *
     * @example
     * CurlyBracketParser.variables('Hello {{name}}'); // => ["{{name}}"]
     */
    static variables(string: string): string[];

    /**
     * Check if any variable token is included in the given string.
     *
     * @example
     * CurlyBracketParser.isAnyVariableIncluded('Hello {{name}}'); // => true
     */
    static isAnyVariableIncluded(string: string): boolean;

    /**
     * Check if at least one of the given variable names is included in the given string.
     *
     * @example
     * CurlyBracketParser.includesOneVariableOf(['name'], 'Hello {{name}}'); // => true
     */
    static includesOneVariableOf(variable_names: string[], string: string): boolean;
}

export = CurlyBracketParser;
