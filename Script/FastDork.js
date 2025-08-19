document.addEventListener('DOMContentLoaded', async function() {

    tabStructure();

    const errorId = $('#error');
    const msgError = $('.msg-error');
    const payloadInput = $('#payload-input');
    const listTab1 = $('#list-tab1');
    const listTab2 = $('#list-tab2');
    const nbrTab2 =  $('#nbr2');
    const targetTab1 = $('#target');
    const listNameId = $('#listname');
    const selectModTab1 = $('#select-mod');
    const importBtn = $('#import');
    const allList = $('.list');
    const listDel = $('#listdel');
    const urlGoogle = 'https://www.google.com/search?q=';
    const urlGithub = 'https://github.com/search?q=';

    const sucessCheck = '<div class="success-checkmark" hidden><div class="check-icon"><span class="icon-line line-tip"></span>\
        <span class="icon-line line-long"></span><div class="icon-circle"></div><div class="icon-fix"></div></div><p id="msgsuccess"></p></div>';

    const defaultPayloads = [
        'site:*replace* inurl:installer-log.txt intext:DUPLICATOR INSTALL-LOG',
        'site:*replace* confidential | top secret | classified | undisclosed',
        'site:*replace* intitle:"Index of"',
        'site:*replace* filetype:xls',
        'site:*replace* "<?php"',
        'site:*replace* inurl:redirect',
        'inurl:*replace* site:http://s3.amazonaws.com confidential OR "top secret"',
        'site:"*replace*" ext:(doc | pdf | xls | txt | rtf | odt | ppt | xml)'
    ];

    const reconPayloads = [
        'site:repl.it intext:*replace*',
        'site:zoom.us inurl:*replace*',
        'site:atlassian.net inurl:*replace*',
        'site:s3.amazonaws.com inurl:*replace*',
        'site:trello.com *replace*',
        'site:jsdelivr.net *replace*',
        'site:codeshare.io *replace*',
        'site:pastebin.com *replace*',
        'site:bitbucket.org *replace*',
        'site:*.atlassian.net *replace*',
        'site:gitlab *replace*',
        'site:scribd.com *replace*',
        'site:npmjs.com *replace*'
    ];

    const extension = [
        'site:*replace* ext:php',
        'site:*replace* ext:jsp',
        'site:*replace* ext:axd',
        'site:*replace* ext:ashx',
        'site:*replace* ext:aspx',
        'site:*replace* ext:cfm'
    ];

    const githubDork = [
        '"*replace*" db_password',
        '"*replace*" "Authorization: Bearer"',
        '"*replace*" filename:vim_settings.xml',
        '"*replace*" language:shell',
        '"*replace*" language:python',
        '"*replace*" fb_secret',
        '"*replace*" sendkeys',
        '"*replace*" pwd',
        '"*replace*" mailgun',
        '"*replace*" mailchimp',
        '"*replace*" dotfiles',
        '"*replace*" filename:.dockercfg auth',
        '"*replace*" apikey',
        '"*replace*" ssh language:yaml'
    ];

    const domainExample = [
        'example.com',
        'subdomain.example.com',
        'dev.example.com',
        'test.example.com'
    ];

    // Listen for storage changes to update UI in real-time
    chrome.storage.onChanged.addListener(function(changes, namespace) {
        if (namespace === 'local' && changes.DATA_RESULT) {
            const data = changes.DATA_RESULT.newValue;
            if (data) {
                fillListInput(data, true);
                chrome.storage.local.remove('DATA_RESULT');
            }
        }
    });

    function tabStructure() {
        const tabs = document.getElementById('icetab-container').children;
        const tabContents = document.getElementById('icetab-content').children;

        let myFunction = function() {
            let tabChange = this.mynum;
            for (let int = 0; int < tabContents.length; int++) {
                tabContents[int].className = ' tabcontent';
                tabs[int].className = ' icetab';
            }
            tabContents[tabChange].classList.add('tab-active');
            this.classList.add('current-tab');
        };

        for (let index = 0; index < tabs.length; index++) {
            tabs[index].mynum = index;
            tabs[index].addEventListener('click', myFunction, false);
        }
    }

    function validateAnimation(text) {
        $(".sucessCheck").replaceWith(sucessCheck);
        $("#msgsuccess").text(text);
        $(".success-checkmark").show();
        $(".check-icon").hide();
        setTimeout(function() {
            $(".check-icon").show();
        }, 10);
        setTimeout(function() {
            $("#msgsuccess").text("");
        }, 1000);
        $(".success-checkmark").delay(350).fadeOut('slow');
    }

    function choiceTab() {
        $('.switch label').on('click', function() {
            const indicator = $(this).parent('.switch').find('span');
            if ($(this).hasClass('right')) {
                $(indicator).addClass('right');
            } else {
                $(indicator).removeClass('right');
            }
        });
    }
    choiceTab();

    function extractUrlFromString(){
        if (payloadInput.val()){
            const urlRegex = /(?:(?:https?|ftp|file):\/\/|www|\*\.|ftp\.)(?:\([-A-Z0-9+&@#\/%=~_|$?!:,.]*\)|[-A-Z0-9+&@#\/%=~_|$?!:,.])*(?:\([-A-Z0-9+&@#\/%=~_|$?!:,.]*\)|[A-Z0-9+&@#\/%=~_|$])/igm;
            let url = payloadInput.val().match(urlRegex);
            if (url){
                url = url.join();
                payloadInput.val(url.replaceAll(',', '\n'));
                removeDuplicate();
            } else {
                payloadInput.val("No links detected");
            }
            getNumberPayload();
        } else {
            payloadInput.val("To extract links, paste raw data here.\nThen click on the link icon.");
        }
    }

    $("#links").click(function() {
        extractUrlFromString();
    });

    function validateBtn(div, reset) {
        if (reset) {
            $(div).css({border: "1px solid #4CAF50", color: "#4CAF50"});
        } else {
            $(div).css({border: "1px solid #f90", color: "#f90"});
        }
    }

    async function getDataFromImportURL(url, textBtn, tab, autoSave, key) {
        if (tab.url.indexOf(url) > -1) {
            if (key) { await changeSelectTab2(key); }

            importBtn.text(textBtn);
            importBtn.css("display", "inline-block");
            importBtn.prop('title', 'Auto save : ' + autoSave);
            showDorkList();

            importBtn.off('click').on('click', async function() {
                if (key) { await saveSelectTab2(key); }
                const checkList = parseInt(listTab2.val());
                if (checkList === 0) {
                    msgError.text("You forgot to select list !").show();
                } else {
                    msgError.hide();
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['Script/getData.js']
                    });
                    await getDataFromStorage(autoSave);
                }
            });
        }
    }

    async function getDataFromStorage(autoSave) {
        const result = await chrome.storage.local.get("DATA_RESULT");
        const data = result.DATA_RESULT;
        if (data) {
            await fillListInput(data, autoSave);
            await chrome.storage.local.remove("DATA_RESULT");
        }
    }

    async function fillListInput(data, autoSave) {
        payloadInput.val(payloadInput.val() + data.replaceAll(',', '\n'));
        payloadInput.val(payloadInput.val() + "\n");

        removeDuplicate();

        if (autoSave) {
            await saveToArray();
            validateAnimation("Saved...");
        }

        getNumberPayload();
        const resultMinus = parseInt(nbrTab2.text()) - 1;
        nbrTab2.text(resultMinus);
        await chrome.storage.local.remove("DATA_RESULT");
    }

    function limitNbrTab(nbr) {
        if (parseInt(nbr) > 20) {
            $('#go').hide();
            $('#limit').show();
        } else {
            $('#limit').hide();
            $('#go').show();
        }
    }

    async function changeSelectTab2(key) {
        const result = await chrome.storage.local.get("tab2Save-" + key);
        const listTab2Mem = result["tab2Save-" + key];
        if (listTab2Mem != null) {
            $("#list-tab2 option:contains(" + listTab2Mem + ")").attr('selected', 'selected').trigger('change');
        }
    }

    async function saveSelectTab2(key) {
        const data = {};
        data["tab2Save-" + key] = $("#list-tab2 option:selected").text();
        await chrome.storage.local.set(data);
    }

    function resetListVal() {
        allList.val(0).trigger('change');
    }

    function removeDuplicate() {
        const data = payloadInput.val();
        const result = data.split(/\n/g).filter((word, i, arr) => arr.indexOf(word) === i);
        payloadInput.val(result.join('\n'));
    }

    chrome.tabs.query({ active: true, currentWindow: true }, async function(tabs) {
        if (!tabs || tabs.length === 0) return;
        const tab = tabs[0];

        await getDataFromImportURL(urlGoogle, "Import links from Google", tab, true, "goo");
        await getDataFromImportURL("https://bugcrowd.com/", "Import links from Bugcrowd", tab, false);
        await getDataFromImportURL("https://github.com/search", "Import links from Github", tab, true, "git");
        await getDataFromImportURL("https://www.exploit-db.com/google-hacking-database", "Import dorks from Exploit DB", tab, true);

        if (tab.url.indexOf("programs") > -1) {
            await getDataFromImportURL("https://app.intigriti.com/", "Import links from Intigriti", tab, false);
        }

        if (tab.url.indexOf("?type=team") > -1) {
            showDorkList();
            await getDataFromImportURL("https://hackerone.com/", "Import links from HackerOne", tab, false);
        }
    });

    payloadInput.focusout(function() {
        removeEmptyLines();
    });

    function removeEmptyLines() {
        payloadInput.val(payloadInput.val().replace(/^\s*[\r\n]/gm, '').replace(/\n+$/, ''));
        getNumberPayload();
    }

    function getNumberPayload() {
        const lineCount = payloadInput.val().split("\n").length;
        nbrTab2.text(lineCount);
    }

    function showDorkList() {
        $(".icetab").removeClass("current-tab");
        $(".tabcontent").removeClass("tab-active");
        $(".icetab:nth-child(2)").addClass("current-tab");
        $(".tabcontent:nth-child(2)").addClass("tab-active");
    }

    $("#return").click(function() {
        listTab2.hide("fast");
        $("#pastepayload").show();
        $("#addpayload").show();
        $("#return").hide();
        validateBtn("#pastepayload", false);
        validateBtn("#addpayload", false);
    });

    function checkListName() {
        const checkRegex = /^[a-zA-Z0-9\-]*$/;
        return listNameId.val().match(checkRegex);
    }

    async function addList(listName, payload) {
        if (checkListName()) {
            const data = {};
            data[listName] = JSON.stringify(payload);
            await chrome.storage.local.set(data);
            validateAnimation("Saved!");
        } else {
            $("#info").text('Error, remove special characters.').show();
            hideErrorTab3();
            throw new Error("Invalid list name");
        }
    }

    async function exampleBDD() {
        await chrome.storage.local.set({ "example": JSON.stringify(0) });
        await addList("List-Default", defaultPayloads);
        await addList("List-Recon", reconPayloads);
        await addList("List-Github", githubDork);
        await addList("List-Domain", domainExample);
        await addList("List-Exts", extension);
    }

    const result = await chrome.storage.local.get("example");
    const example = result.example ? JSON.parse(result.example) : null;

    if (example !== 0) {
        await exampleBDD();
    }

    async function optionSave() {
        const gooChecked = $('#goodork').is(':checked');
        const saveTar = targetTab1.val();
        const listVal1 = $("#list-tab1 option:selected").text();
        const selectMod = selectModTab1.val();

        let saveOption = {
            GooGit: gooChecked,
            Target: saveTar,
            List: listVal1,
            ModeV: selectMod,
        };

        await chrome.storage.local.set({ "saveOption": JSON.stringify(saveOption) });
        await replaceOption();
    }

    async function replaceOption() {
        const result = await chrome.storage.local.get("saveOption");
        if (!result.saveOption) return;
        const saveOption = JSON.parse(result.saveOption);

        if (!saveOption.GooGit) {
            $("#gitdork").prop("checked", true);
            $($('.switch').find('span')).addClass('right');
        }

        targetTab1.val(saveOption.Target);
        $("#list-tab1 option:contains(" + saveOption.List + ")").attr('selected', 'selected');
        selectModTab1.val(saveOption.ModeV);
        await nbrList($("#list-tab1 option:selected").text());
        limitNbrTab($('#nbr').text());
    }

    async function checkSaveBtn() {
        const result = await chrome.storage.local.get("target-1");
        const saveTarget = result["target-1"] ? JSON.parse(result["target-1"]) : null;

        if (saveTarget === 1) {
            $("#tarsav").prop("checked", true);
        }

        if ($('input[name=savetarget]').is(':checked')) {
            await replaceOption();
        }

        $("#tarsav").click(async function() {
            if ($('input[name=savetarget]').is(':checked')) {
                await chrome.storage.local.set({ "target-1": 1 });
                await optionSave();
            } else {
                await chrome.storage.local.set({ "target-1": 0 });
            }
        });
    }

    function sliceChrAndNbr() {
        listNameId.keyup(function() {
            let n = $(this).val();
            if (n.match("^[a-zA-Z0-9\-]*$") == null) {
                $(this).val(n.slice(0, -1));
            }
        });
    }

    sliceChrAndNbr();

    async function createList() {
        if (!listNameId.val()) {
            $("#info").text('Empty List Name').show();
            hideErrorTab3();
        } else {
            await addList("List-" + listNameId.val().toLowerCase(), '');
            await appendListName();
        }
    }

    $("#createlist").click(async function() {
        await createList();
        resetListVal();
    });

    function hideErrorTab1() {
        $("#target").focusin(function() {
            $(this).siblings("#target").hide();
            errorId.hide();
            targetTab1.css({ border: "none", borderBottom: "1px solid #f90" });
            $("#error").css("display", "none");
        });
    }

    function hideErrorTab3() {
        $("#listname").focusin(function() {
            $(this).siblings("#listname").hide();
            $("#info").hide();
        });
    }

    function getContentFromClipboard() {
        navigator.clipboard.readText().then(text => {
            payloadInput.val(text);
        }).catch(err => {
            console.error('Failed to read clipboard contents: ', err);
        });
    }

    $("#paste").click(function() {
        getContentFromClipboard();
    });

    function resetList() {
        $("#info").replaceWith('<div id="info" class="info">Reset all data ? <button id="resetyes">YES</button><button id="resetno">NO</button></div>').css("margin-top", "9px");

        $("#resetyes").click(async function() {
            await chrome.storage.local.clear();
            await exampleBDD();
            validateAnimation("Reset!");
            $("#info").hide();
            await appendListName();
        });

        $("#resetno").click(function() {
            $("#info").hide();
        });
    }

    $("#reset").click(function() {
        resetList();
    });

    async function deleteList(listName) {
        await chrome.storage.local.remove(listName);
        await appendListName();
        resetListVal();
    }

    $("#deletelist").click(async function() {
        const valListDel = parseInt(listDel.val());
        if (valListDel === 0) {
            $('#info').show().text('Choose list');
            listDel.change(function() {
                $('#info').hide();
            });
        } else {
            await deleteList("List-" + $("#listdel option:selected").text());
            validateAnimation("Deleted!");
        }
    });

    async function appendListName() {
        $(".addopt").remove();
        const items = await chrome.storage.local.get(null);
        let x = 0;
        for (let key in items) {
            if (key.indexOf("List-") >= 0) {
                x++;
                let displayName = key.replace('List-', '');
                allList.append('<option class="addopt" value=' + x + '>' + displayName + '</option>');
            }
        }
        await saveList();
    }

    async function saveList() {
        const result = await chrome.storage.local.get("list-save");
        const listSave = result["list-save"];
        if (listSave) {
            listTab1.val(listSave);
        }
    }

    await appendListName();
    await checkSaveBtn();

    function getListName() {
        return 'List-' + $("#list-tab2 option:selected").text();
    }

    async function saveToArray() {
        removeDuplicate();
        let lines = [];
        $.each(payloadInput.val().split(/\n/), function(i, line) {
            if (line) {
                lines.push(line);
            }
        });
        await addList(getListName(), lines);
    }

    $("#prefix").change(function() {
        msgError.hide();
    });

    function openLink(id, url) {
        $(id).click(function() {
            chrome.tabs.create({ url: url })
        });
    }

    openLink('#version', 'https://github.com/SKVNDR/FastDork');
    openLink('#exploit-db', 'https://www.exploit-db.com/google-hacking-database');

    $("#save").click(async function() {
        if (parseInt(listTab2.val()) === 0) {
            listTab2.css('border', '1px solid red');
        } else {
            removeEmptyLines();
            await saveToArray();
            getNumberPayload();
            validateAnimation("Saved!");
        }
    });

    async function getData(listName) {
        const result = await chrome.storage.local.get(listName);
        const storedNames = result[listName] ? JSON.parse(result[listName]) : [];
        let dataList = storedNames.toString().replace(/\,/g, "\n");
        payloadInput.val(dataList);
    }

    function errorMsgTab1(msg) {
        errorId.text(msg).css("display", "block");
        targetTab1.css("border", "1px solid red");
        $("#error").css("background", "#b71c1cc9");
        hideErrorTab1();
    }

    function tabDork(domain, target, choice, oneDork) {
        let dmnTarget = targetTab1.val();
        let replaceTarget = target.replace('*replace*', domain);

        if (choice) { //google dork
            if (oneDork) {
                dmnTarget = targetTab1.val();
                replaceTarget = dmnTarget.replace('*replace*', target);
                if (dmnTarget.indexOf("*replace*") >= 0) {
                    chrome.tabs.create({ url: urlGoogle + encodeURIComponent(replaceTarget) + '&filter=0' });
                } else {
                    errorMsgTab1('You forgot to add *replace*');
                }
            } else {
                if (dmnTarget.indexOf("*replace*") >= 0) {
                    errorMsgTab1('Remove *replace* and select list with strings');
                } else {
                    chrome.tabs.create({ url: urlGoogle + encodeURIComponent(replaceTarget) + '&filter=0' });
                }
            }
        } else { // github dork
            if (oneDork) {
                dmnTarget = targetTab1.val();
                if (dmnTarget.indexOf("*replace*") >= 0) {
                    replaceTarget = dmnTarget.replace('*replace*', target);
                    chrome.tabs.create({ url: urlGithub + encodeURIComponent(replaceTarget) + '&type=Code' });
                } else {
                    errorMsgTab1('You forgot to add *replace*');
                }
            } else {
                if (dmnTarget.indexOf("*replace*") >= 0) {
                    errorMsgTab1('Remove *replace* and select list with strings');
                } else {
                    chrome.tabs.create({ url: urlGithub + encodeURIComponent(replaceTarget) + '&type=Code' });
                }
            }
        }
    }

    async function payloadDork(domain, listName, choice, oneDork) {
        const listNameValTab1 = 'List-' + $("#list-tab1 option:selected").text();
        const result = await chrome.storage.local.get(listNameValTab1);
        const storedNames = result[listNameValTab1] ? JSON.parse(result[listNameValTab1]) : [];

        $.each(storedNames, function(index, value) {
            tabDork(domain, value, choice, oneDork);
        });
    }

    async function nbrList(listName) {
        listName = "List-" + listName;
        const result = await chrome.storage.local.get(listName);
        const storedNames = result[listName] ? JSON.parse(result[listName]) : [];
        if (parseInt(listTab1.val()) === 0) {
            $("#nbr").text('0');
        } else {
            $("#nbr").text(storedNames.length);
        }
    }

    listTab2.on('change', async function() {
        msgError.hide();
        listTab2.css('border', '1px solid #666');
        $("#addpayload").css("margin-top", "5px");
        const listDorkAdd = parseInt(listTab2.val());
        if (listDorkAdd === 0) {
            clearPayloadInput();
        } else {
            const listName = getListName();
            await getData(listName);
            getNumberPayload();
        }
    });

    function copyToClipBoard() {
        const txt = payloadInput.val();
        navigator.clipboard.writeText(txt).then(() => {
            console.log('Copy to clipboard successful');
        }).catch(err => {
            console.error('Error while copying to clipboard: ', err);
        });
    }

    $("#clipboard").click(function() {
        copyToClipBoard();
        validateAnimation("Saved in clipboard");
    });

    function clearPayloadInput() {
        payloadInput.val('');
        nbrTab2.text('0');
    }

    $("#clear").click(function() {
        clearPayloadInput();
    });

    function selectMod() {
        selectModTab1.change(function() {
            let selectModVal = parseInt($('#select-mod option:selected').val());
            if (selectModVal === 1) {
                targetTab1.attr("placeholder", "ex:Site:*replace* inurl:..");
            } else {
                targetTab1.attr("placeholder", "example.com");
            }
        });
    }

    selectMod();

    listTab1.on('change', async function() {
        $(".alert").hide();
        listTab1.css("border", "1px solid #666");
        let listNbr = $("#list-tab1 option:selected").text();
        await nbrList(listNbr);
        limitNbrTab($('#nbr').text());
    });

    async function getDataOpenTabs() {
        let dmnTarget = targetTab1.val();
        let list = parseInt(listTab1.val());
        let selMod = parseInt($("#select-mod").val());

        if (dmnTarget.length) {
            if (list === 0) {
                errorId.text('List not set !').show();
                listTab1.css("border", "1px solid red");
            } else {
                await payloadDork(dmnTarget, list, $('#goodork').is(':checked'), selMod);
            }
        } else {
            errorId.text('Empty value !').show();
            targetTab1.css("border", "1px solid red");
            hideErrorTab1();
        }
    }

    $("#go").click(async function() {
        await getDataOpenTabs();
    });
});