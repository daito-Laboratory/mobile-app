-- V14: 送金に内容のメモを付けられるようにする（docs/transfer.md の T-9）
-- 書かなかった送金と、今までの送金は NULL のまま

ALTER TABLE transfers
    ADD COLUMN memo VARCHAR(30) CHECK (btrim(memo) <> ''); -- 何のお金か（任意。例：昨日のランチ代）
